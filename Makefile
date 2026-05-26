include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-pl100-modem
PKG_VERSION:=0.1.0
PKG_RELEASE:=1
PKG_MAINTAINER:=ravatz
PKG_LICENSE:=MIT
PKGARCH:=all

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-pl100-modem
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=PL100 LTE modem status and watcher
  DEPENDS:=+curl +luci-base +rpcd
endef

define Package/luci-app-pl100-modem/description
 LuCI status page and signal-aware auto-connect watcher for the
 internal LTE modem on the BOLT PL100 / BOLT Arion.
endef

define Build/Compile
endef

define Package/luci-app-pl100-modem/install
	$(INSTALL_DIR) $(1)/usr/libexec
	$(INSTALL_BIN) ./files/usr/libexec/pl100-modem $(1)/usr/libexec/pl100-modem

	$(INSTALL_DIR) $(1)/etc/init.d
	$(INSTALL_BIN) ./files/etc/init.d/pl100-modem-watch $(1)/etc/init.d/pl100-modem-watch

	$(INSTALL_DIR) $(1)/usr/share/luci/menu.d
	$(INSTALL_DATA) ./files/usr/share/luci/menu.d/luci-app-pl100-modem.json $(1)/usr/share/luci/menu.d/luci-app-pl100-modem.json

	$(INSTALL_DIR) $(1)/usr/share/rpcd/acl.d
	$(INSTALL_DATA) ./files/usr/share/rpcd/acl.d/luci-app-pl100-modem.json $(1)/usr/share/rpcd/acl.d/luci-app-pl100-modem.json

	$(INSTALL_DIR) $(1)/www/luci-static/resources/view/status
	$(INSTALL_DATA) ./files/www/luci-static/resources/view/status/pl100_modem.js $(1)/www/luci-static/resources/view/status/pl100_modem.js
endef

define Package/luci-app-pl100-modem/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
[ -x /etc/init.d/rpcd ] && /etc/init.d/rpcd reload >/dev/null 2>&1 || true
[ -x /etc/init.d/uhttpd ] && /etc/init.d/uhttpd reload >/dev/null 2>&1 || true
exit 0
endef

define Package/luci-app-pl100-modem/prerm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
[ -x /etc/init.d/pl100-modem-watch ] && {
	/etc/init.d/pl100-modem-watch stop >/dev/null 2>&1 || true
	/etc/init.d/pl100-modem-watch disable >/dev/null 2>&1 || true
}
exit 0
endef

define Package/luci-app-pl100-modem/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
rm -f /tmp/luci-indexcache
rm -f /tmp/luci-modulecache/* 2>/dev/null || true
[ -x /etc/init.d/rpcd ] && /etc/init.d/rpcd reload >/dev/null 2>&1 || true
[ -x /etc/init.d/uhttpd ] && /etc/init.d/uhttpd reload >/dev/null 2>&1 || true
exit 0
endef

$(eval $(call BuildPackage,luci-app-pl100-modem))
