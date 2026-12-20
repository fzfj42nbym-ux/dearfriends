#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ "$(uname -s)" != Darwin ]]; then
  echo "Этот скрипт запускается на Mac с Xcode." >&2
  exit 1
fi
if [[ -z "${DEVELOPER_DIR:-}" && -d /Applications/Xcode.app/Contents/Developer ]]; then
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fi
if ! xcodebuild -version || ! xcrun --sdk iphonesimulator --show-sdk-version; then
  echo "Открой Xcode, заверши первую настройку и установи поддержку iOS." >&2
  exit 1
fi
plutil -lint DearFriends/Info.plist DearFriends.xcodeproj/project.pbxproj
project=DearFriends.xcodeproj
if [[ "${1:-}" == "--check" ]]; then
  xcodebuild -project "$project" -scheme DearFriends -configuration Debug -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
  exit 0
fi
devices="$(xcrun simctl list devices available)"
id="$(awk '/iPhone.*\((Booted|Shutdown)\)/ {gsub(/[()]/,"",$(NF-1));if ($NF=="(Booted)") {print $(NF-1);found=1;exit} if (!first) first=$(NF-1)} END {if(!found)print first}' <<< "$devices")"
if [[ -z "$id" ]]; then
  echo "Установи в Xcode → Settings → Components симулятор iOS и добавь iPhone в Devices and Simulators." >&2
  exit 1
fi
if ! grep -Fq "($id) (Booted)" <<< "$devices"; then
  xcrun simctl boot "$id"
fi
open -a Simulator --args -CurrentDeviceUDID "$id"
xcrun simctl bootstatus "$id" -b
data="$PWD/DerivedData"
xcodebuild -project "$project" -scheme DearFriends -configuration Debug -destination "platform=iOS Simulator,id=$id" -derivedDataPath "$data" CODE_SIGNING_ALLOWED=NO build
app="$data/Build/Products/Debug-iphonesimulator/DearFriends.app"
bundle=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Info.plist")
xcrun simctl install "$id" "$app"
xcrun simctl launch "$id" "$bundle" -TestPush
echo "Для проверки уведомления разреши показ, войди по коду и перетащи Chat.apns на симулятор."
open "$project"
