# luci-app-pl100-modem

LuCI app for monitoring and controlling the internal LTE modem on the BOLT PL100 / BOLT Arion running OpenWrt.

[README Bahasa Indonesia](README.md)

## Features

- Shows operator, PLMN, LTE band, PCI, Cell ID, eNB ID, RSSI, RSRP, RSRQ, SINR, WAN IPv4, DNS, and PDN status.
- Maps Indonesian PLMN values to operator names.
- Keeps the modem web session active while the LuCI page is open, then logs out automatically after the page is left.
- Provides a real OpenWrt service: `/etc/init.d/pl100-modem-watch`.
- The watcher checks signal every 5 seconds.
- If signal is valid and data is disconnected, the watcher sets Always On and requests data connect.
- If there is no valid signal, the watcher waits and does not spam connect requests.

## Install

Download the `.ipk` file from GitHub Releases, then install it on the router:

```sh
scp -O luci-app-pl100-modem_0.1.0-1_all.ipk root@<openwrt-ip>:/tmp/
ssh root@<openwrt-ip> 'opkg install /tmp/luci-app-pl100-modem_0.1.0-1_all.ipk'
```

Open LuCI:

```text
Status > PL100 LTE Modem
```

## Watcher Service

The watcher can be controlled from the LuCI Start/Stop button, or from shell:

```sh
/etc/init.d/pl100-modem-watch start
/etc/init.d/pl100-modem-watch stop
/etc/init.d/pl100-modem-watch enable
/etc/init.d/pl100-modem-watch disable
```

## Compatibility

- BOLT PL100 / BOLT Arion
- OpenWrt `21.02.x`
- OpenWrt `24.10.x`
- target `ramips/mt7621`

## Build with OpenWrt SDK

This repository is a proper OpenWrt package. Build it with an SDK matching the target firmware.

Example for OpenWrt `21.02.7` target `ramips/mt7621`:

```sh
curl -L -o /tmp/openwrt-sdk.tar.xz \
  https://archive.openwrt.org/releases/21.02.7/targets/ramips/mt7621/openwrt-sdk-21.02.7-ramips-mt7621_gcc-8.4.0_musl.Linux-x86_64.tar.xz
tar -xf /tmp/openwrt-sdk.tar.xz -C /tmp
SDK_DIR="$(find /tmp -maxdepth 1 -type d -name 'openwrt-sdk-*' | head -n 1)"
mkdir -p "$SDK_DIR/package/luci-app-pl100-modem"
rsync -a --delete --exclude '.git' --exclude 'dist' ./ "$SDK_DIR/package/luci-app-pl100-modem/"
make -C "$SDK_DIR" defconfig
make -C "$SDK_DIR" package/luci-app-pl100-modem/compile V=s
```

IPK output:

```text
$SDK_DIR/bin/packages/*/base/luci-app-pl100-modem_0.1.0-1_all.ipk
```

## PL100 Notes

This app runs on the OpenWrt router and talks directly to the internal modem at:

```text
http://169.254.0.1
```

This package is based on the PESI modem web API observed on the BOLT PL100 / BOLT Arion.
