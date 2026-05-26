# luci-app-pl100-modem

LuCI app untuk monitoring modem LTE internal BOLT PL100 / BOLT Arion di OpenWrt.

[English README](README.en.md)

## Fitur

- Menampilkan operator, PLMN, LTE band, PCI, Cell ID, eNB ID, RSSI, RSRP, RSRQ, SINR, WAN IPv4, DNS, dan status PDN.
- Mengubah PLMN Indonesia menjadi nama operator yang lebih mudah dibaca.
- Menjaga session web modem tetap aktif saat halaman LuCI dibuka, lalu logout otomatis setelah halaman ditinggalkan.
- Menyediakan service OpenWrt: `/etc/init.d/pl100-modem-watch`.
- Watcher mengecek sinyal setiap 5 detik.
- Kalau sinyal valid dan data masih disconnected, watcher akan set Always On lalu request connect.
- Kalau belum ada sinyal valid, watcher menunggu dan tidak spam connect request.

## Cara Install

Download file `.ipk` dari halaman GitHub Releases, lalu install ke router:

```sh
scp -O luci-app-pl100-modem_0.1.0-1_all.ipk root@<ip-openwrt>:/tmp/
ssh root@<ip-openwrt> 'opkg install /tmp/luci-app-pl100-modem_0.1.0-1_all.ipk'
```

Setelah install, buka LuCI:

```text
Status > PL100 LTE Modem
```

## Service Watcher

Watcher bisa dikontrol dari tombol Start/Stop di halaman LuCI. Bisa juga lewat shell:

```sh
/etc/init.d/pl100-modem-watch start
/etc/init.d/pl100-modem-watch stop
/etc/init.d/pl100-modem-watch enable
/etc/init.d/pl100-modem-watch disable
```

## Kompatibilitas

- BOLT PL100 / BOLT Arion
- OpenWrt `21.02.x`
- OpenWrt `24.10.x`
- target `ramips/mt7621`

## Build dari OpenWrt SDK

Repository ini adalah package OpenWrt proper. Build dari SDK yang sesuai dengan firmware target.

Contoh untuk OpenWrt `21.02.7` target `ramips/mt7621`:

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

Output IPK ada di:

```text
$SDK_DIR/bin/packages/*/base/luci-app-pl100-modem_0.1.0-1_all.ipk
```

## Catatan PL100

App ini berjalan di router OpenWrt dan bicara langsung ke modem internal lewat:

```text
http://169.254.0.1
```

Package ini dibuat berdasarkan PESI modem web API yang ditemukan di BOLT PL100 / BOLT Arion.
