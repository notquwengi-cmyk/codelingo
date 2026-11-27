// Links the app icon (assets/codelingo.rc) into the Windows exe with windres.
// Other targets, or a machine without windres, build without the icon.
use std::{env, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rerun-if-changed=assets/codelingo.rc");
    println!("cargo:rerun-if-changed=assets/codelingo.ico");
    println!("cargo:rerun-if-env-changed=CODELINGO_DISCORD_ID");

    let target = env::var("TARGET").unwrap_or_default();
    if !target.contains("windows") {
        return;
    }
    let out = PathBuf::from(env::var("OUT_DIR").unwrap());
    if target.contains("msvc") {
        // MSVC links .res files; rc.exe ships with the Windows SDK.
        let res = out.join("codelingo.res");
        let ok = Command::new("rc")
            .args(["/nologo", "/fo"])
            .arg(&res)
            .arg("assets/codelingo.rc")
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if ok {
            println!("cargo:rustc-link-arg-bins={}", res.display());
        } else {
            println!("cargo:warning=rc.exe not found, building without the app icon");
        }
        return;
    }
    let obj = out.join("codelingo-icon.o");
    let ok = Command::new("windres")
        .args(["-O", "coff", "--include-dir", "assets", "-i", "assets/codelingo.rc", "-o"])
        .arg(&obj)
        .status()
        .map(|s| s.success())
        .unwrap_or(false);
    if ok {
        println!("cargo:rustc-link-arg-bins={}", obj.display());
    } else {
        println!("cargo:warning=windres not found, building without the app icon");
    }
}
