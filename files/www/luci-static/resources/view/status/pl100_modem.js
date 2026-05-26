'use strict';
'require view';
'require fs';
'require poll';
'require ui';

function callModem(action) {
	return fs.exec_direct('/usr/libexec/pl100-modem', [ action || 'status' ], 'json');
}

var heartbeatTimer = null;
var logoutRequested = false;
var HEARTBEAT_INTERVAL = 10000;

function requestLogoutLater() {
	if (logoutRequested)
		return;

	logoutRequested = true;
	callModem('logout-later').catch(function() {});
}

function stopHeartbeat() {
	if (heartbeatTimer) {
		window.clearInterval(heartbeatTimer);
		heartbeatTimer = null;
	}

	requestLogoutLater();
}

function startHeartbeat() {
	logoutRequested = false;

	if (heartbeatTimer)
		window.clearInterval(heartbeatTimer);

	callModem('heartbeat').catch(function() {});

	heartbeatTimer = window.setInterval(function() {
		if (!document.getElementById('pl100-modem-status')) {
			stopHeartbeat();
			return;
		}

		callModem('heartbeat').catch(function() {});
	}, HEARTBEAT_INTERVAL);
}

function field(label, value) {
	return E('tr', { 'class': 'tr' }, [
		E('td', { 'class': 'td left', 'width': '30%' }, [ label ]),
		E('td', { 'class': 'td left' }, [ value || '-' ])
	]);
}

function metric(label, value, hint) {
	return E('div', { 'class': 'pl100-metric' }, [
		E('div', { 'class': 'pl100-metric-label' }, [ label ]),
		E('div', { 'class': 'pl100-metric-value' }, [ cleanValue(value) ]),
		hint ? E('div', { 'class': 'pl100-metric-hint' }, [ hint ]) : ''
	]);
}

function badge(text, cls) {
	return E('span', { 'class': 'pl100-badge ' + (cls || '') }, [ text || '-' ]);
}

function cleanValue(value) {
	if (value === undefined || value === null || value === '' || value === 'NONE' || value === 'N/A')
		return '-';

	return value;
}

function pdnModeName(mode) {
	switch (String(mode || '')) {
	case '1':
		return _('Always on');
	case '2':
		return _('Manual');
	case '3':
		return _('On demand');
	case '0':
		return _('Disabled');
	default:
		return cleanValue(mode);
	}
}

function pdpTypeName(type) {
	switch (String(type || '')) {
	case '0':
		return _('IPv4');
	case '1':
		return _('IPv6');
	case '2':
		return _('IPv4v6');
	default:
		return cleanValue(type);
	}
}

function parsePdn(raw) {
	var parts = String(raw || '').split(',');
	return {
		mode: parts[0] || '',
		modeName: pdnModeName(parts[0]),
		profile: cleanValue(parts[1]),
		pdpType: parts[2] || '',
		pdpTypeName: pdpTypeName(parts[2])
	};
}

function section(title, children) {
	return E('section', { 'class': 'pl100-section' }, [
		E('h3', { 'class': 'pl100-section-title' }, [ title ]),
		E('div', { 'class': 'pl100-grid' }, children)
	]);
}

function renderTable(data) {
	var rows = [
		field(_('Default connection'), data.default_state),
		field(_('Data connection'), data.data_state),
		field(_('Voice connection'), data.voice_state),
		field(_('Data PDN'), data.data_pdn),
		field(_('Service'), data.service),
		field(_('Operator'), data.operator ? '%s (%s)'.format(data.operator, data.plmn || '-') : data.plmn),
		field(_('Frequency'), data.frequency ? '%s MHz'.format(data.frequency) : ''),
		field(_('Bandwidth'), data.bandwidth ? '%s kHz'.format(data.bandwidth) : ''),
		field(_('LTE band'), data.band ? 'B%s'.format(data.band) : ''),
		field(_('PCI'), data.pci),
		field(_('ECI'), data.eci),
		field(_('eNB / Cell'), [ data.enb, data.cell ].filter(Boolean).join(' / ')),
		field(_('RSSI'), data.rssi ? '%s dBm'.format(data.rssi) : ''),
		field(_('RSRP chains'), data.rsrp),
		field(_('RSRQ'), data.rsrq ? '%s dB'.format(data.rsrq) : ''),
		field(_('SINR chains'), data.sinr),
		field(_('Signal level'), data.signal_level),
		field(_('Roaming'), data.roam),
		field(_('SCC frequency'), data.scc_freq),
		field(_('SCC bandwidth'), data.scc_bandwidth)
	];

	return E('table', { 'class': 'table' }, rows);
}

function renderDashboard(data) {
	var connected = data.data_state === 'Connected';
	var hasSignal = data.plmn && data.plmn !== 'NONE' && data.service === 'Valid service' && data.signal_level !== '0';
	var dataPdn = parsePdn(data.data_pdn);
	var isAlwaysOn = dataPdn.mode === '1';
	var isDefaultAuto = data.default_pdn === '1';
	var mode = dataPdn.modeName;
	var autoText = isDefaultAuto ? _('Auto connect active') : _('Auto connect off');
	var watchText = data.watch_running ? _('Watcher running') : _('Watcher stopped');
	var freq = data.frequency ? '%s MHz'.format(data.frequency) : '-';
	var bw = data.bandwidth ? '%s kHz'.format(data.bandwidth) : '-';
	var operator = cleanValue(data.operator || data.plmn);
	var wanIPv4 = cleanValue(data.wan_ipv4);
	var dns = [ data.wan_dns1, data.wan_dns2 ].filter(function(v) {
		return v && v !== '0.0.0.0';
	}).join(' / ');

	return E('div', { 'class': 'pl100-wrap' }, [
		E('style', {}, [`
			.pl100-wrap { display: grid; gap: 1rem; margin-top: 1rem; }
			.pl100-statusbar { display: grid; grid-template-columns: minmax(230px, 1.3fr) repeat(3, minmax(145px, .75fr)); gap: .75rem; align-items: stretch; }
			.pl100-primary { border: 1px solid rgba(90, 160, 220, .45); border-left: 4px solid #4aa3df; border-radius: 8px; padding: 1rem; background: rgba(74, 163, 223, .08); min-height: 7.2rem; }
			.pl100-primary.warn { border-color: rgba(224, 169, 74, .55); border-left-color: #e0a94a; background: rgba(224, 169, 74, .1); }
			.pl100-stat { border: 1px solid var(--border-color-medium, #3b3b3b); border-radius: 8px; padding: .9rem; background: var(--background-color-high, rgba(255,255,255,.035)); min-height: 7.2rem; }
			.pl100-kicker, .pl100-metric-label { color: var(--text-color-medium, #9ea7ad); font-size: .75rem; text-transform: uppercase; letter-spacing: 0; }
			.pl100-title { font-size: 1.55rem; line-height: 1.1; font-weight: 800; margin: .25rem 0 .35rem; overflow-wrap: anywhere; }
			.pl100-stat-value { font-size: 1.2rem; font-weight: 800; margin: .35rem 0 .55rem; overflow-wrap: anywhere; }
			.pl100-subtle, .pl100-metric-hint { color: var(--text-color-medium, #9ea7ad); font-size: .86rem; line-height: 1.3; }
			.pl100-badges { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .65rem; }
			.pl100-badge { display: inline-flex; align-items: center; min-height: 1.7rem; padding: 0 .65rem; border-radius: 999px; font-size: .84rem; font-weight: 800; background: var(--background-color-low, rgba(255,255,255,.04)); border: 1px solid var(--border-color-medium, #444); white-space: nowrap; }
			.pl100-badge.ok { background: rgba(25, 135, 84, .16); border-color: rgba(73, 190, 125, .65); color: #52d88b; }
			.pl100-badge.warn { background: rgba(210, 140, 30, .16); border-color: rgba(232, 177, 75, .68); color: #ffc65c; }
			.pl100-badge.bad { background: rgba(205, 64, 64, .15); border-color: rgba(230, 105, 105, .62); color: #ff8b8b; }
			.pl100-section { display: grid; gap: .55rem; }
			.pl100-section-title { margin: .2rem 0 0; font-size: 1rem; font-weight: 800; color: var(--text-color-high, inherit); }
			.pl100-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: .65rem; }
			.pl100-metric { border: 1px solid var(--border-color-medium, #3b3b3b); border-radius: 8px; padding: .8rem .85rem; background: var(--background-color-high, rgba(255,255,255,.035)); min-height: 5.1rem; }
			.pl100-metric-value { font-size: 1.14rem; line-height: 1.15; font-weight: 800; margin-top: .28rem; overflow-wrap: anywhere; }
			.pl100-actions { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: flex-end; margin-bottom: .8rem; }
			.pl100-actions .btn { min-width: 9.5rem; }
			@media (max-width: 900px) { .pl100-statusbar { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
			@media (max-width: 600px) { .pl100-statusbar { grid-template-columns: 1fr; } .pl100-actions { justify-content: stretch; } .pl100-actions .btn { flex: 1 1 45%; } }
		`]),
		E('div', { 'class': 'pl100-statusbar' }, [
			E('div', { 'class': 'pl100-primary ' + (hasSignal ? '' : 'warn') }, [
				E('div', { 'class': 'pl100-kicker' }, [ _('Current network') ]),
				E('div', { 'class': 'pl100-title' }, [ operator ]),
				E('div', { 'class': 'pl100-subtle' }, [ data.plmn && data.plmn !== 'NONE' ? _('PLMN %s').format(data.plmn) : _('Waiting for valid LTE service') ]),
				E('div', { 'class': 'pl100-badges' }, [
					badge(hasSignal ? _('Signal valid') : _('No valid signal'), hasSignal ? 'ok' : 'warn'),
					badge(connected ? _('Data connected') : _('Data disconnected'), connected ? 'ok' : 'bad')
				])
			]),
			E('div', { 'class': 'pl100-stat' }, [
				E('div', { 'class': 'pl100-kicker' }, [ _('Auto connect') ]),
				E('div', { 'class': 'pl100-stat-value' }, [ autoText ]),
				E('div', { 'class': 'pl100-subtle' }, [ _('Mode: %s').format(mode) ]),
				E('div', { 'class': 'pl100-badges' }, [ badge(isDefaultAuto ? _('Default PDN on') : _('Default PDN off'), isDefaultAuto ? 'ok' : 'warn') ])
			]),
			E('div', { 'class': 'pl100-stat' }, [
				E('div', { 'class': 'pl100-kicker' }, [ _('Watcher') ]),
				E('div', { 'class': 'pl100-stat-value' }, [ watchText ]),
				E('div', { 'class': 'pl100-subtle' }, [ _('Interval: %s seconds').format(data.watch_interval || '5') ]),
				E('div', { 'class': 'pl100-badges' }, [ badge(data.watch_running ? _('Enabled on boot') : _('Stopped'), data.watch_running ? 'ok' : 'warn') ])
			]),
			E('div', { 'class': 'pl100-stat' }, [
				E('div', { 'class': 'pl100-kicker' }, [ _('WAN address') ]),
				E('div', { 'class': 'pl100-stat-value' }, [ wanIPv4 ]),
				E('div', { 'class': 'pl100-subtle' }, [ _('WAN status: %s').format(cleanValue(data.wan_status)) ]),
				E('div', { 'class': 'pl100-badges' }, [ badge(data.wan_status === 'Connected' ? _('IPv4 ready') : _('No lease'), data.wan_status === 'Connected' ? 'ok' : 'warn') ])
			])
		]),
		section(_('Signal quality'), [
			metric(_('RSSI'), data.rssi ? '%s dBm'.format(data.rssi) : '-', _('Received signal strength')),
			metric(_('RSRQ'), data.rsrq ? '%s dB'.format(data.rsrq) : '-', _('Signal quality')),
			metric(_('RSRP chains'), data.rsrp, _('4x4 MIMO receive power')),
			metric(_('SINR chains'), data.sinr, _('4x4 MIMO signal-to-noise')),
			metric(_('Signal level'), data.signal_level, data.service || '')
		]),
		section(_('Cell information'), [
			metric(_('PCI'), data.pci, _('Physical cell ID')),
			metric(_('Cell ID'), data.cell, data.eci ? _('ECI %s').format(data.eci) : ''),
			metric(_('eNB ID'), data.enb, _('Base station ID')),
			metric(_('LTE band'), data.band ? 'B%s'.format(data.band) : '-', '%s, %s'.format(freq, bw)),
			metric(_('SCC'), data.scc_freq && data.scc_freq !== 'NONE' ? data.scc_freq : _('None'), data.scc_bandwidth || ''),
			metric(_('Roaming'), data.roam, data.service || '')
		]),
		section(_('Connection details'), [
			metric(_('WAN IPv4'), data.wan_ipv4, data.wan_status ? _('WAN status: %s').format(data.wan_status) : ''),
			metric(_('IPv4 DNS'), dns, _('PDP type: %s').format(data.pdn_type || '-')),
			metric(_('Data mode'), dataPdn.modeName, _('Profile: %s, PDP: %s').format(dataPdn.profile, dataPdn.pdpTypeName)),
			metric(_('Default PDN'), isDefaultAuto ? _('Enabled') : _('Disabled'), isDefaultAuto ? _('Auto connect is enabled') : _('Auto connect is disabled')),
			metric(_('Watcher'), data.watch_running ? _('Running') : _('Stopped'), data.watch_enabled ? _('Enabled on boot') : _('Disabled on boot'))
		])
	]);
}

return view.extend({
	load: function() {
		return L.resolveDefault(callModem('status'), { ok: false, error: 'Unable to read modem status' });
	},

	handleConnect: function(ev) {
		ev.currentTarget.disabled = true;
		ev.currentTarget.classList.add('spinning');
		return callModem('connect').then(L.bind(function(data) {
			this.update(data);
			if (data && data.connect_skipped)
				ui.addNotification(null, E('p', _('No valid LTE signal; connect request skipped.')), 'warning');
			else
				ui.addNotification(null, E('p', _('Data connect requested.')), 'info');
		}, this)).catch(function(e) {
			ui.addNotification(null, E('p', e.message || e), 'danger');
		}).finally(function() {
			ev.currentTarget.disabled = false;
			ev.currentTarget.classList.remove('spinning');
		});
	},

	handleWatchToggle: function(ev) {
		var running = ev.currentTarget.getAttribute('data-running') === '1';
		ev.currentTarget.disabled = true;
		ev.currentTarget.classList.add('spinning');
		return callModem(running ? 'watch-stop' : 'watch-start').then(L.bind(function() {
			return callModem('status');
		}, this)).then(L.bind(function(data) {
			this.update(data);
			ui.addNotification(null, E('p', running ? _('Signal watcher stopped.') : _('Signal watcher started.')), 'info');
		}, this)).catch(function(e) {
			ui.addNotification(null, E('p', e.message || e), 'danger');
		}).finally(function() {
			ev.currentTarget.disabled = false;
			ev.currentTarget.classList.remove('spinning');
		});
	},

	update: function(data) {
		var box = document.getElementById('pl100-modem-status');
		if (!box)
			return;

		if (!data || data.ok !== true) {
			box.replaceChildren(E('div', { 'class': 'alert-message warning' }, [
				_('Unable to read modem status: '), data && data.error ? data.error : _('unknown error')
			]));
			return;
		}

		box.replaceChildren(renderDashboard(data));
	},

	render: function(data) {
		startHeartbeat();
		window.addEventListener('pagehide', stopHeartbeat, { once: true });
		window.addEventListener('beforeunload', stopHeartbeat, { once: true });
		var watcherRunning = data && data.watch_running;

		var root = E('div', {}, [
			E('h2', _('PL100 LTE Modem')),
			E('div', { 'class': 'cbi-section' }, [
				E('p', { 'class': 'cbi-section-descr' }, _('Internal LTE modem status and data connection controls.')),
				E('div', { 'class': 'right' }, [
					E('button', {
						'class': 'btn cbi-button ' + (watcherRunning ? 'cbi-button-remove' : 'cbi-button-save'),
						'data-running': watcherRunning ? '1' : '0',
						'click': ui.createHandlerFn(this, 'handleWatchToggle')
					}, [ watcherRunning ? _('Stop Watcher') : _('Start Watcher') ])
				]),
				E('div', { 'id': 'pl100-modem-status' }, [
					data && data.ok === true ? renderDashboard(data) : E('div', { 'class': 'alert-message warning' }, [
						_('Unable to read modem status.')
					])
				])
			])
		]);

		poll.add(L.bind(function() {
			return callModem('status').then(L.bind(this.update, this)).catch(function() {});
		}, this), 10);

		return root;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
