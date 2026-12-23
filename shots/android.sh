set -x
cd shots; mkdir -p out; export PATH="$PATH:$HOME/.maestro/bin"
node stub.mjs > out/stub-android.log 2>&1 &
sleep 2
adb shell settings put global hide_error_dialogs 1
adb install -r fake.apk
rc=0
for t in light dark; do
  adb shell cmd uimode night $([ $t = dark ] && echo yes || echo no)
  maestro test -e NAME=android-$t flow.yaml || rc=1
done
cp -r ~/.maestro/tests out/tests; find out -name "*.png" | head -80
exit $rc
