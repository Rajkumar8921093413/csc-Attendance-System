@echo off
echo Setting Environment Variables temporarily...

set ANDROID_HOME=C:\Users\DELL\AppData\Local\Android\Sdk
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr

set PATH=%ANDROID_HOME%\emulator;%ANDROID_HOME%\cmdline-tools\latest\bin;%ANDROID_HOME%\tools;%ANDROID_HOME%\tools\bin;%ANDROID_HOME%\platform-tools;%JAVA_HOME%\bin;%PATH%

echo Environment set. Checking adb and java...
adb version
java -version

echo Starting React Native Android...
yarn android
