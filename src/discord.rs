//! Discord Rich Presence over Discord's local IPC pipe, with no extra dependency.
//! A frame is [opcode: u32 LE][length: u32 LE][JSON]. Opcode 0 is the handshake,
//! 1 a command or its reply, 2 Discord closing the connection.
//!
//! It needs a Discord application id, set at build time or run time with
//! CODELINGO_DISCORD_ID. Without one, or with Discord closed, nothing happens.

use serde_json::{json, Value};
use std::io::{Read, Write};
use std::sync::mpsc::{channel, Receiver, RecvTimeoutError, Sender};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

/// What to show, or None to clear it.
pub type Activity = Option<(String, String)>;

/// Discord allows about 5 updates per 20 seconds, so updates are merged to one per 4.
const GAP: Duration = Duration::from_secs(4);
/// How long to wait before trying again when Discord isn't running.
const RETRY: Duration = Duration::from_secs(15);

pub struct Presence {
    tx: Option<Sender<Activity>>,
}

impl Presence {
    pub fn start() -> Presence {
        let Some(id) = app_id() else { return Presence { tx: None } };
        let (tx, rx) = channel();
        std::thread::spawn(move || run(id, rx));
        Presence { tx: Some(tx) }
    }

    pub fn available(&self) -> bool {
        self.tx.is_some()
    }

    pub fn set(&self, a: Activity) {
        if let Some(tx) = &self.tx {
            let _ = tx.send(a);
        }
    }
}

fn app_id() -> Option<String> {
    std::env::var("CODELINGO_DISCORD_ID")
        .ok()
        .or_else(|| option_env!("CODELINGO_DISCORD_ID").map(String::from))
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty() && s.chars().all(|c| c.is_ascii_digit()))
}

fn run(id: String, rx: Receiver<Activity>) {
    let started = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    let mut conn: Option<Pipe> = None;
    let mut pending: Option<Activity> = None;
    let mut last: Option<Instant> = None;
    let mut retry_at = Instant::now();
    let mut nonce = 0u64;
    loop {
        let wait = match &pending {
            None => Duration::from_secs(3600),
            Some(_) => {
                let gap = last.map(|t| GAP.saturating_sub(t.elapsed())).unwrap_or_default();
                gap.max(retry_at.saturating_duration_since(Instant::now()))
            }
        };
        match rx.recv_timeout(wait) {
            Ok(a) => {
                pending = Some(a);
                continue;
            }
            Err(RecvTimeoutError::Disconnected) => return,
            Err(RecvTimeoutError::Timeout) => {}
        }
        let Some(a) = pending.take() else { continue };
        if conn.is_none() {
            conn = connect(&id);
            if conn.is_none() {
                // Nothing to clear on a connection that doesn't exist.
                if a.is_some() {
                    pending = Some(a);
                }
                retry_at = Instant::now() + RETRY;
                continue;
            }
        }
        nonce += 1;
        let p = conn.as_mut().unwrap();
        if set_activity(p, &a, started, nonce).is_err() {
            conn = None;
            pending = Some(a);
            retry_at = Instant::now() + RETRY;
        }
        last = Some(Instant::now());
    }
}

fn clip(s: &str) -> Option<String> {
    // Discord takes 2 to 128 characters for each line.
    let s: String = s.trim().chars().take(128).collect();
    (s.chars().count() >= 2).then_some(s)
}

fn set_activity(p: &mut Pipe, a: &Activity, started: u64, nonce: u64) -> std::io::Result<()> {
    let mut args = json!({ "pid": std::process::id() });
    if let Some((details, state)) = a {
        let mut act = json!({
            "timestamps": { "start": started },
            "assets": { "large_image": "codelingo", "large_text": "Codelingo" },
        });
        if let Some(d) = clip(details) {
            act["details"] = json!(d);
        }
        if let Some(s) = clip(state) {
            act["state"] = json!(s);
        }
        args["activity"] = act;
    }
    write_frame(p, 1, &json!({ "cmd": "SET_ACTIVITY", "args": args, "nonce": nonce.to_string() }))?;
    let (op, _) = read_frame(p)?;
    if op == 2 {
        return Err(std::io::Error::new(std::io::ErrorKind::ConnectionAborted, "closed by Discord"));
    }
    Ok(())
}

fn write_frame(p: &mut Pipe, op: u32, v: &Value) -> std::io::Result<()> {
    let body = v.to_string().into_bytes();
    let mut buf = Vec::with_capacity(8 + body.len());
    buf.extend_from_slice(&op.to_le_bytes());
    buf.extend_from_slice(&(body.len() as u32).to_le_bytes());
    buf.extend_from_slice(&body);
    p.write_all(&buf)?;
    p.flush()
}

fn read_frame(p: &mut Pipe) -> std::io::Result<(u32, Value)> {
    let mut head = [0u8; 8];
    p.read_exact(&mut head)?;
    let op = u32::from_le_bytes([head[0], head[1], head[2], head[3]]);
    let len = u32::from_le_bytes([head[4], head[5], head[6], head[7]]) as usize;
    if len > 1 << 20 {
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidData, "frame too large"));
    }
    let mut body = vec![0u8; len];
    p.read_exact(&mut body)?;
    Ok((op, serde_json::from_slice(&body).unwrap_or(Value::Null)))
}

#[cfg(windows)]
type Pipe = std::fs::File;
#[cfg(unix)]
type Pipe = std::os::unix::net::UnixStream;

#[cfg(windows)]
fn open(i: u32) -> Option<Pipe> {
    std::fs::OpenOptions::new().read(true).write(true).open(format!(r"\\.\pipe\discord-ipc-{i}")).ok()
}

#[cfg(unix)]
fn open(i: u32) -> Option<Pipe> {
    let dir = ["XDG_RUNTIME_DIR", "TMPDIR", "TMP", "TEMP"].iter().find_map(|k| std::env::var(k).ok()).unwrap_or_else(|| "/tmp".into());
    std::os::unix::net::UnixStream::connect(format!("{dir}/discord-ipc-{i}")).ok()
}

/// Discord listens on the first free pipe of discord-ipc-0 to 9.
fn connect(id: &str) -> Option<Pipe> {
    (0..10).find_map(|i| {
        let mut p = open(i)?;
        write_frame(&mut p, 0, &json!({ "v": 1, "client_id": id })).ok()?;
        let (op, v) = read_frame(&mut p).ok()?;
        (op == 1 && v["evt"] == "READY").then_some(p)
    })
}
