set -x
cd shots; mkdir -p out; export PATH="$PATH:$HOME/.maestro/bin"
node stub.mjs > out/stub-ios.log 2>&1 &
UDID=$(xcrun simctl list devices available -j | node -e 'const d=JSON.parse(require("fs").readFileSync(0));const a=Object.entries(d.devices).filter(([k])=>k.includes("iOS")).flatMap(([,v])=>v).filter(x=>/^iPhone 1[67]( Pro)?$/.test(x.name));console.log(a.at(-1).udid)')
xcrun simctl boot $UDID; xcrun simctl bootstatus $UDID -b
xcrun simctl install $UDID fake.app
rc=0
for t in light dark; do
  xcrun simctl ui $UDID appearance $t
  maestro --device $UDID test -e NAME=ios-$t flow.yaml || rc=1
done
cp -r ~/.maestro/tests out/tests; find out -name '*.png' | wc -l
exit $rc
