# Sources for the coding intro videos

Research notes from official pages, checked 2026-11-28. langs.json takes its facts from here.

## Coding language intro facts — batch 1 (official sources only)

Checked 2026-11-28. Quotes are verbatim and under 15 words.

---

## Python

1. **HELLO**: no docs.python.org page I checked has a "Hello, world" program (looked at tutorial index, `tutorial/introduction.html`, `tutorial/appetite.html`, `using/cmdline.html`).
   - python.org homepage ("Simple output (with Unicode)"), typed at the interactive prompt:
     ```python
     >>> print("Hello, I'm Python!")
     Hello, I'm Python!
     ```
     Output: `Hello, I'm Python!`. URL: https://www.python.org/
   - The python.org wiki has the classic text, but the page is marked "Legacy Wiki Page" and its spacing is non-standard:
     ```python
     print ('Hello, world!')
     ```
     Output: `Hello, world!` (expected, but the page does not show it). URL: https://wiki.python.org/python/getting-started/SimplePrograms.html
2. **RUNS**: The standard Python reads and runs your code with an interpreter. There is no separate compile step.
   Quote: "Python is an interpreted language" ... "no compilation and linking is necessary." URL: https://docs.python.org/3/tutorial/appetite.html
   Nuance: the glossary says "Python source code is compiled into bytecode", which happens inside the CPython interpreter. URL: https://docs.python.org/3/glossary.html
3. **COMMENT**: `#`. Quote: "Comments in Python start with the hash character, `#`". URL: https://docs.python.org/3/tutorial/introduction.html
4. **FOR**: Working quickly and integrating systems more effectively. Tagline: "lets you work quickly and integrate systems more effectively." URL: https://www.python.org/

Version note: Python 3.0 replaced the print statement with `print()`. Python 2 used `print "..."`, and Python 3 uses `print("...")` (https://docs.python.org/3/whatsnew/3.0.html). The docs I read were for 3.15.2.

---

## JavaScript (source: MDN, developer.mozilla.org. MDN is documentation, not the standards body. The standard is ECMA-262.)

1. **HELLO**: MDN has no page with the exact line `console.log("Hello, world!")`. The closest console example is on the MDN Console API page:
   ```js
   let myString = "Hello world";

   // Output "Hello world" to the console
   console.log(myString);
   ```
   Output: `Hello world` (no comma, no "!"). URL: https://developer.mozilla.org/en-US/docs/Web/API/Console_API
   MDN's beginner walkthrough sets a heading in a web page instead of printing: `myHeading.textContent = "Hello world!";`. URL: https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website/Adding_interactivity
2. **RUNS**: The engine runs JavaScript (usually in the browser), compiling it as it goes. There is no ahead-of-time compile step.
   Quote: "JavaScript is a lightweight interpreted (or just-in-time compiled) programming language". URL: https://developer.mozilla.org/en-US/docs/Web/JavaScript
   Another MDN page says "the compilation is handled at run time, rather than ahead of time." URL: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/What_is_JavaScript
3. **COMMENT**: `//`. Quote: "A single line comment is written after a double forward slash (`//`)". URL: https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/What_is_JavaScript (also https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Grammar_and_types)
4. **FOR**: Making web pages interactive, and it also runs outside browsers (for example Node.js). Quote: "used to make webpages interactive". URL: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Introduction

---

## Rust

1. **HELLO** (The Rust Book, Listing 1-1, `main.rs`):
   ```rust
   fn main() {
       println!("Hello, world!");
   }
   ```
   Output: `Hello, world!`. URL: https://doc.rust-lang.org/book/ch01-02-hello-world.html
2. **RUNS**: You compile Rust ahead of time with `rustc` into an executable, then run that executable.
   Quote: "Rust is an ahead-of-time compiled language". URL: https://doc.rust-lang.org/book/ch01-02-hello-world.html
3. **COMMENT**: `//`. Quote: "the idiomatic comment style starts a comment with two slashes". URL: https://doc.rust-lang.org/book/ch03-04-comments.html
4. **FOR**: Reliable, efficient software. Tagline: "empowering everyone to build reliable and efficient software." URL: https://www.rust-lang.org/

---

## Java

1. **HELLO**: two official versions. **They differ by JDK version.**
   - Current dev.java tutorial (uses JDK 27; this style is final since JDK 25):
     ```java
     void main() {
         IO.println("Hello, World!");
     }
     ```
     Output: `Hello, World!`. Run with `java MyFirstJavaApp.java`. URL: https://dev.java/learn/first-steps/first-java-code/getting-started/
   - Classic Oracle tutorial (the page says it was "written for JDK 8"):
     ```java
     class HelloWorldApp {
         public static void main(String[] args) {
             System.out.println("Hello World!"); // Display the string.
         }
     }
     ```
     Output: `Hello World!` (no comma). URL: https://docs.oracle.com/javase/tutorial/getStarted/application/index.html
   - JEP 512 ("Compact Source Files and Instance Main Methods") is "Closed / Delivered" in Release 25. URL: https://openjdk.org/jeps/512
2. **RUNS**: `javac` compiles source to bytecode in `.class` files, and the `java` launcher runs that bytecode on the JVM.
   Quote: "compiled into `.class` files by the `javac` compiler". URL: https://docs.oracle.com/javase/tutorial/getStarted/intro/definition.html
   Version note: dev.java says that since Java SE 11 you can merge the two steps "by executing a .java file directly." (`java File.java`)
3. **COMMENT**: `//`. Quote: "The compiler ignores everything from `//` to the end of the line." URL: https://docs.oracle.com/javase/tutorial/getStarted/application/index.html
4. **FOR** (weak): Oracle's java.com says it is a platform "upon which many services and applications are built." The dev.java homepage tagline ("The Destination for Java Developers") does not say what Java is for. URL: https://www.java.com/en/download/help/whatis_java.html

---

## C++ (source: isocpp.org, the Standard C++ Foundation site, and cppreference. cppreference is a community wiki, not the ISO standard.)

1. **HELLO**: from Stroustrup's "A Tour of C++: The Basics" chapter, a PDF hosted on isocpp.org (C++11 era, section 2.2.1):
   ```cpp
   #include <iostream>

   int main()
   {
       std::cout << "Hello, World!\n";
   }
   ```
   Output: `Hello, World!` followed by a newline. URL: https://isocpp.org/images/uploads/2-Tour-Basics.pdf (linked from https://isocpp.org/tour)
2. **RUNS**: A compiler turns C++ source into object files, and a linker joins them into an executable. The compiler depends on your system (for example g++, Clang or Visual C++, listed at https://isocpp.org/get-started).
   Quote: "C++ is a compiled language." URL: https://isocpp.org/images/uploads/2-Tour-Basics.pdf
3. **COMMENT**: `//`. Tour quote: "The double slash, //, begins a comment that extends to the end of the line." cppreference calls these "C++-style" or "single-line" comments. URLs: https://isocpp.org/images/uploads/2-Tour-Basics.pdf and https://en.cppreference.com/w/cpp/comment
4. **FOR**: General-purpose language, especially systems programming. Quote: "general-purpose programming language with a bias towards systems programming". URL: https://isocpp.org/wiki/faq/big-picture

---

## Go

1. **HELLO** (official tutorial, `hello.go`):
   ```go
   package main

   import "fmt"

   func main() {
       fmt.Println("Hello, World!")
   }
   ```
   Output: `Hello, World!` (run with `go run .`). URL: https://go.dev/doc/tutorial/getting-started
2. **RUNS**: The `go` tool compiles Go to a native executable. `go build` and `go install` produce the program, and `go run` compiles and then runs it.
   Quote: "Run compiles and runs the named main Go package." URL: https://pkg.go.dev/cmd/go
   go.dev/doc/code says `go install` "builds the hello command, producing an executable". URL: https://go.dev/doc/code
3. **COMMENT**: `//`. Quote: "Line comments start with the character sequence `//`". URL: https://go.dev/ref/spec (language version go1.27, May 26, 2026)
4. **FOR**: Simple, secure, scalable systems. Tagline: "Build simple, secure, scalable systems with Go". URL: https://go.dev/

---

## Disagreements / version differences

- **Go**: official pages print different text. The tutorial prints `Hello, World!`, while "How to Write Go Code" (https://go.dev/doc/code) prints `fmt.Println("Hello, world.")`.
- **Java**: dev.java (JDK 25+) shows `void main() { IO.println("Hello, World!"); }`. The Oracle tutorial (JDK 8) shows a class with `public static void main` and prints `Hello World!`. Direct `java File.java` works from Java SE 11, and multi-file source programs from Java SE 22.
- **Python**: Python 2 used `print "..."`, and Python 3.0+ uses `print(...)`. python.org prints "Hello, I'm Python!" rather than "Hello, world!".
- **JavaScript**: the MDN text varies: "Hello world" (Console API), "Hello world!" (beginner walkthrough), and the alert `Hello ${yourName}` called with "World" (Guide intro).
- **C++**: the official-site program is C++11-era `std::cout`. I did not check whether any official page shows the C++23 `std::println`.
- **Capitalisation of the output**: Rust and Python-wiki use "Hello, world!". Go-tutorial, dev.java and C++ Tour use "Hello, World!".

## Gaps

- Python: no docs.python.org page found with a "Hello, world!" program. I used the python.org homepage example and a legacy python.org wiki page instead.
- JavaScript: the exact line `console.log("Hello, world!")` was NOT FOUND on MDN (checked the Console API page, the console.log reference, Guide/Introduction, What_is_JavaScript and Adding_interactivity). The closest is the two-line Console API example that prints `Hello world`.
- Java FOR: dev.java has no "what Java is for" tagline. I used java.com's wording, which is vague.
- C++: no official beginner tutorial. The hello-world comes from a Stroustrup book chapter PDF hosted on isocpp.org. I did not check the ISO standard text, because it is not freely available.
- Go: the getting-started tutorial never uses the word "compile". The compile wording comes from the `go` command docs.

## Coding language intro facts: batch 2 (C#, Ruby, Lua, Swift, Kotlin)

Official sources only. Checked 2026-11-28. Quotes are verbatim and under 15 words.

---

## C#

1. **HELLO.** Top-level statements, no class or `Main`. The beginner tutorial shows:
   ```csharp
   Console.WriteLine("Hello, World!");
   ```
   Output: `Hello, World!`
   URL: https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/tutorials/hello-world
   (The tutorial runs it as a file-based app: `dotnet hello-world.cs`, with the .NET 10 SDK.)
   - Version note: top-level statements arrived in C# 9: "C# 9 was released with .NET 5." Its feature list includes "Top-level statements". https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-version-history
   - File-based apps (one `.cs` file, no project) start with C# 14 / .NET 10: "Beginning with C# 14 and .NET 10, you can create file-based apps". https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/overview
   - `dotnet new console` "uses top-level statements by default". https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/program-structure/top-level-statements
   - The older form (`class Program { static void Main() ... }`) is still valid. "Both formats compile to the same code." (overview page)
2. **RUNS.** C# is compiled ahead of time to .NET intermediate language (CIL/IL), and a JIT compiler turns that into native code when the program runs.
   - "C# is a *compiled* language." The tools are `dotnet build` and `dotnet run`. https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/overview
   - "Compiling translates your source code into common intermediate language (CIL)". At execution time, "a just-in-time (JIT) compiler translates the CIL into native code." https://learn.microsoft.com/en-us/dotnet/standard/managed-execution-process
3. **COMMENT.** `//`. "C# single line comments start with `//`". https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/overview
4. **FOR.** A cross-platform, general-purpose language for building almost any app, from IoT devices to the cloud. Page wording: "a cross-platform general purpose language"; "Learn how to write any application using the C# programming language." https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/overview and https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/

**Where official C# pages disagree:**
- The overview's hello program is `Console.WriteLine("Hello, World");`, with no `!`. The tutorial and the file-based example use `"Hello, World!"`. The top-level-statements page uses `"Hello World!"`, with no comma.
- The tutorial's code prints `Hello, World!`, but its prose says it prints "Hello World!" (no comma). For the video, use the code: `Hello, World!`.
- The run command differs. The tutorial uses `dotnet hello-world.cs` and the overview uses `dotnet run hello-world.cs`. Both are on official pages.

---

## Ruby

1. **HELLO.** ruby-lang.org's Quickstart ("Ruby in Twenty Minutes") shows it in IRB, the interactive shell:
   ```
   irb(main):002:0> puts "Hello World"
   Hello World
   => nil
   ```
   The program line is `puts "Hello World"`. Output: `Hello World` (no comma, no `!`). The `=> nil` line is IRB showing the result of the last expression, not program output.
   URL: https://www.ruby-lang.org/en/documentation/quickstart/
   (The homepage sample class prints `Hello World!` through `g.salute`, but that is a multi-line class example, not the smallest program. https://www.ruby-lang.org/en/)
2. **RUNS.** Ruby code is read and run by an interpreter. The reference implementation is MRI.
   - "community often referred to as MRI (“Matz’s Ruby Interpreter”)" https://www.ruby-lang.org/en/about/
   - Comments are "ignored by the interpreter". https://www.ruby-lang.org/en/documentation/quickstart/4/
   - The Quickstart runs code in `irb`. A page showing the plain `ruby file.rb` command: NOT FOUND (see Gaps).
3. **COMMENT.** `#`. "anything on a line after a hash mark is a comment". https://www.ruby-lang.org/en/documentation/quickstart/4/ (the about page also shows `# y is now equal to 11`)
4. **FOR.** Homepage tagline: "A Programmer's Best Friend". The about page calls it "a beautiful, artful language" and "a language of careful balance." https://www.ruby-lang.org/en/ and https://www.ruby-lang.org/en/about/
   - Note: the old tagline, "focus on simplicity and productivity", is no longer on the homepage or in its meta description. Don't use it.

---

## Lua

1. **HELLO.** *Programming in Lua* (1st edition, online), chapter 1:
   ```lua
   print("Hello World")
   ```
   Output: `Hello World`. The page says the program "just prints "Hello World"".
   Run it with `lua hello.lua`.
   URL: https://www.lua.org/pil/1.html
   - Version note: the 1st edition of PIL was written for Lua 5.0. The current manual is 5.4. `print("Hello World")` is the same in both.
2. **RUNS.** The standard `lua` program compiles source to bytecode and runs it on a virtual machine. Code can also be precompiled ahead of time with `luac`.
   - "runs by interpreting bytecode with a register-based virtual machine" https://www.lua.org/manual/5.4/manual.html (§1)
   - "Chunks can also be precompiled into binary form; see the program luac" (manual §3.3.2)
   - PIL suggests "the stand-alone interpreter (that is, the `lua` executable)". https://www.lua.org/pil/1.html
3. **COMMENT.** `--`. "A comment starts with a double hyphen (--) anywhere outside a string." https://www.lua.org/manual/5.4/manual.html (§3.1). Also see https://www.lua.org/pil/1.3.html
4. **FOR.** A powerful, efficient, lightweight scripting language that you embed in apps, and a leading language in games. Page wording: "a powerful, efficient, lightweight, embeddable scripting language"; "currently the leading scripting language in games". https://www.lua.org/about.html

**Small wording difference:** the about page says "on a register-based virtual machine". The manual says "with a register-based virtual machine". The meaning is the same.

---

## Swift

1. **HELLO.** *The Swift Programming Language*, "A Swift Tour":
   ```swift
   print("Hello, world!")
   // Prints "Hello, world!"
   ```
   Output: `Hello, world!` (lowercase w). The second line is a comment.
   "in Swift, this line of code is a complete program." It needs no `main()` and no semicolons.
   URL: https://docs.swift.org/swift-book/documentation/the-swift-programming-language/guidedtour/
   (That page renders with JavaScript. The text was read from its data file, https://docs.swift.org/swift-book/data/documentation/the-swift-programming-language/guidedtour.json)
2. **RUNS.** Swift is compiled ahead of time. The Swift compiler turns source code into native machine code.
   - "translating Swift source code into efficient, executable machine code." https://www.swift.org/documentation/swift-compiler/
   - "Swift code is compiled and optimized to get the most out of modern hardware." (The Swift Programming Language, "About Swift": https://docs.swift.org/swift-book/documentation/the-swift-programming-language/aboutswift/)
   - The tools ship with a REPL too: "Swift REPL and debugger (LLDB)". https://www.swift.org/about/
3. **COMMENT.** `//`. "Single-line comments begin with two forward-slashes (//)". https://docs.swift.org/swift-book/documentation/the-swift-programming-language/thebasics/
4. **FOR.** A general-purpose language for everything from systems code to mobile, desktop and cloud apps. Homepage: "Swift is the powerful, flexible, multiplatform programming language." About page: "Suitable for everything from systems programming, through mobile and desktop apps, to cloud services". https://www.swift.org/ and https://www.swift.org/about/

---

## Kotlin

1. **HELLO.** Kotlin tour, "Hello world":
   ```kotlin
   fun main() {
       println("Hello, world!")
       // Hello, world!
   }
   ```
   Output: `Hello, world!` (lowercase w). The `// Hello, world!` line is a comment that shows the output.
   "The `main()` function is where your program starts from".
   URL: https://kotlinlang.org/docs/kotlin-tour-hello-world.html
2. **RUNS.** For the JVM, the `kotlinc` compiler compiles code ahead of time to JVM bytecode (class files, here packed in a .jar), and `java` runs it. Kotlin can also compile to JavaScript, Wasm, or native code.
   - "When targeting the JVM, Kotlin produces Java-compatible bytecode." https://kotlinlang.org/docs/faq.html
   - Commands: `kotlinc hello.kt -include-runtime -d hello.jar`, then `java -jar hello.jar`. https://kotlinlang.org/docs/command-line.html
   - Native target: "compiles Kotlin to native code that can run without a VM." (FAQ)
3. **COMMENT.** `//`. Kotlin "supports single-line (or end-of-line) and multi-line (block) comments". The example is `// This is an end-of-line comment`. https://kotlinlang.org/docs/basic-syntax.html#comments
4. **FOR.** A concise, multiplatform language for the JVM, Android, JavaScript, Wasm and native. Homepage tagline: "Concise. Multiplatform. Fun." FAQ: "targets the JVM, Android, JavaScript, Wasm, and Native." https://kotlinlang.org/ and https://kotlinlang.org/docs/faq.html

**Where official Kotlin pages disagree:** the tour prints `"Hello, world!"` (lowercase w). The command-line page uses `println("Hello, World!")` (capital W). Use the tour version.

---

## Gaps

- **Ruby, plain `ruby` command:** NOT FOUND. Checked the Quickstart pages 1 and 4, the about page and the homepage. Quickstart page 1 uses `irb`; page 4 mentions "the interpreter" and a Unix first line, but never shows `ruby file.rb`. "Interpreter" is backed only by the MRI name and the comment sentence.
- **Ruby, standalone "Hello, world!" file:** NOT FOUND as a plain script on ruby-lang.org. The only smallest form is the IRB session (`puts "Hello World"`, with no comma or `!`).
- **Swift, compiler executable name (`swiftc`):** NOT FOUND on the pages checked (swift.org/about, swift.org/documentation/swift-compiler). They say only "The Swift compiler command line tool". Don't name `swiftc` on screen without another source.
- **Lua, explicit output line:** PIL shows no separate output block. The output `Hello World` is taken from the page's own sentence that the program "just prints "Hello World"".
- **Kotlin, sentence saying the hello program's output:** the tour has no separate output block. The output is the in-code comment `// Hello, world!`.
- **Capitalisation of "Hello, world" differs by source** (on screen, match the language you show):
  - C#: `Hello, World!`
  - Ruby: `Hello World`
  - Lua: `Hello World`
  - Swift: `Hello, world!`
  - Kotlin: `Hello, world!`
