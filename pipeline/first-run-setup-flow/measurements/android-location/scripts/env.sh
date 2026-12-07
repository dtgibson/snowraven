# env.sh: the build and emulator shell (release skill, Android section). Sourced by every script here.
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export NDK_HOME="$ANDROID_HOME/ndk/27.2.12479018"
export PATH="/opt/homebrew/opt/openjdk@17/bin:$HOME/.tauri/gradle-8.14.3/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/build-tools/36.0.0:$PATH"
ADB="$ANDROID_HOME/platform-tools/adb"
PKG=com.dtgibson.snowraven
a() { "$ADB" -s "${SER:-emulator-5554}" "$@"; }
