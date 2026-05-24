const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

let idCounter = 0;
function gid() { return 't' + (++idCounter); }
function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function buildTopic(node) {
    let title, children;
    if (typeof node === 'string') {
        title = node; children = [];
    } else {
        title = node[0]; children = node[1] || [];
    }
    const tid = gid();
    const ts = Date.now().toString();
    let xml = `<topic id="${tid}" timestamp="${ts}"><title>${esc(title)}</title>`;
    if (children.length > 0) {
        xml += '<children><topics type="attached">';
        for (const c of children) xml += buildTopic(c);
        xml += '</topics></children>';
    }
    xml += '</topic>';
    return xml;
}

const mindmap = [
    "hostapd-2.11 函数调用流程", [

    ["1. 程序启动流程", [
        ["main()", [
            ["hostapd_init()", [
                ["hostapd_interface_init()", [
                    ["hostapd_interface_init2()", [
                        ["hostapd_setup_interface()", [
                            ["hostapd_select_hw_mode()"],
                            ["hostapd_check_ht_capab()"],
                            ["hostapd_setup_interface_complete()", [
                                ["hostapd_setup_bss()", [
                                    ["hostapd_setup_encryption()"],
                                    ["ieee802_1x_init()"],
                                    ["wpa_init()"],
                                    ["ieee802_11_set_beacon()", [
                                        ["ieee802_11_build_ap_params()"],
                                        ["hostapd_set_ap_params() [驱动]"],
                                    ]],
                                    ["accounting_init()"],
                                ]],
                            ]],
                        ]],
                    ]],
                ]],
            ]],
            ["eloop_register_signal_terminate()"],
            ["eloop_run() ← 进入主事件循环"],
        ]],
    ]],

    ["2. 802.11 管理帧处理", [
        ["ieee802_11_mgmt() [帧入口]", [
            ["handle_auth() [认证帧]", [
                ["handle_auth_sae() [WPA3-SAE]", [
                    ["sae_parse_commit()"],
                    ["sae_process_commit()"],
                    ["sae_accept_sta()"],
                ]],
                ["handle_auth_fils() [FILS认证]", [
                    ["fils_hlp_finish_assoc()"],
                ]],
                ["auth_sae_init_committed()"],
            ]],
            ["handle_assoc() [关联帧]", [
                ["hostapd_get_aid()"],
                ["copy_sta_ht_capab() [802.11n]"],
                ["copy_sta_vht_capab() [802.11ac]"],
                ["copy_sta_he_capab() [802.11ax]"],
                ["copy_sta_eht_capab() [802.11be]"],
                ["wpa_auth_sta_associated() → 触发WPA握手"],
                ["ieee802_1x_new_station() → 触发802.1X"],
                ["hostapd_sta_assoc() [驱动]"],
            ]],
            ["handle_deauth() [去认证]", [
                ["ap_sta_deauthenticate()"],
                ["wpa_auth_sta_deinit()"],
                ["ieee802_1x_free_station()"],
                ["accounting_sta_stop()"],
            ]],
            ["handle_disassoc() [去关联]", [
                ["ap_sta_disassociate()"],
            ]],
            ["ieee802_11_sa_query_action() [SA Query]"],
        ]],
    ]],

    ["3. WPA/WPA2 四次握手", [
        ["wpa_auth_sta_associated() [触发]", [
            ["wpa_sm_step() [状态机驱动]", [
                ["① SEND Msg1/4", [
                    ["wpa_send_eapol()"],
                    ["→ 生成 ANonce"],
                    ["→ __wpa_send_eapol()"],
                    ["→ 发送 EAPOL-Key(ANonce)"],
                ]],
                ["② RECV Msg2/4", [
                    ["wpa_receive()"],
                    ["→ wpa_verify_key_mic()"],
                    ["→ wpa_derive_ptk() 派生PTK"],
                    ["→ 验证 SNonce + MIC"],
                ]],
                ["③ SEND Msg3/4", [
                    ["__wpa_send_eapol()"],
                    ["→ 安装 GTK"],
                    ["→ 发送 EAPOL-Key(ANonce,GTK,MIC)"],
                ]],
                ["④ RECV Msg4/4", [
                    ["wpa_receive()"],
                    ["→ wpa_verify_key_mic()"],
                    ["→ wpa_auth_set_port()=AUTHORIZED"],
                    ["→ ieee802_1x_notify_port_enabled()"],
                ]],
            ]],
        ]],
        ["802.11r FT 快速漫游", [
            ["wpa_ft_process_auth_req()", [
                ["wpa_ft_derive_pmk_r1()"],
                ["wpa_ft_encrypt_r1kh()"],
            ]],
            ["wpa_ft_process_reassoc_req()", [
                ["wpa_ft_parse_ies()"],
                ["wpa_ft_install_ptk()"],
            ]],
        ]],
        ["WPA3-SAE 握手", [
            ["sae_process_commit()"],
            ["sae_derive_ptk()"],
            ["→ 转入四次握手流程"],
        ]],
    ]],

    ["4. IEEE 802.1X 认证", [
        ["ieee802_1x_new_station() [新站点]", [
            ["eapol_auth_alloc()", [
                ["eap_server_sm_init()", [
                    ["eap_server_sm_step() [EAP状态机]"],
                ]],
            ]],
        ]],
        ["ieee802_1x_receive() [接收EAPOL]", [
            ["eapol_auth_step()", [
                ["eap_server_sm_step()", [
                    ["EAP方法分发:", [
                        ["eap_server_identity_process()"],
                        ["eap_server_tls_process()"],
                        ["eap_server_peap_process()"],
                        ["eap_server_ttls_process()"],
                        ["eap_server_mschapv2_process()"],
                        ["eap_server_pwd_process()"],
                        ["eap_server_sim_process()"],
                        ["eap_server_aka_process()"],
                        ["eap_server_fast_process()"],
                        ["eap_server_teap_process()"],
                    ]],
                ]],
                ["RADIUS转发:", [
                    ["ieee802_1x_encapsulate_radius()"],
                    ["→ radius_client_send()"],
                ]],
            ]],
        ]],
        ["认证完成回调:", [
            ["ieee802_1x_set_sta_authorized()"],
            ["ieee802_1x_notify_port_enabled()"],
            ["accounting_sta_start()"],
        ]],
    ]],

    ["5. RADIUS 交互流程", [
        ["认证请求 (Access-Request)", [
            ["ieee802_1x_encapsulate_radius()", [
                ["radius_msg_new(RADIUS_AUTH)"],
                ["radius_msg_add_attr() 添加属性"],
                ["add_common_radius_attr()"],
                ["radius_msg_finish_srv() 签名"],
                ["radius_client_send() 发送"],
            ]],
        ]],
        ["认证响应 (Access-Accept/Reject)", [
            ["radius_client_receive()", [
                ["radius_msg_parse() 解析"],
                ["radius_msg_verify() 验证"],
                ["回调 → ieee802_1x_receive_auth()"],
                ["→ 解析RADIUS属性"],
                ["→ ieee802_1x_set_sta_authorized()"],
            ]],
        ]],
        ["计费交互", [
            ["accounting_sta_start()", [
                ["radius_msg_new(RADIUS_ACCT)"],
                ["radius_client_send() → Acct-Start"],
            ]],
            ["accounting_sta_interim()", [
                ["→ Acct-Interim-Update"],
            ]],
            ["accounting_sta_stop()", [
                ["→ Acct-Stop"],
            ]],
        ]],
        ["内置RADIUS服务器", [
            ["radius_server_init()"],
            ["radius_server_process()"],
        ]],
    ]],

    ["6. Beacon/Probe 处理", [
        ["ieee802_11_set_beacon() [设置Beacon]", [
            ["ieee802_11_build_ap_params()", [
                ["hostapd_eid_supp_rates()"],
                ["hostapd_eid_ht_capabilities() [HT]"],
                ["hostapd_eid_vht_capabilities() [VHT]"],
                ["hostapd_eid_he_capab() [HE]"],
                ["hostapd_eid_eht_capab() [EHT]"],
                ["hostapd_eid_rsnxe() [RSN扩展]"],
                ["hostapd_eid_rnr() [邻居报告]"],
                ["hostapd_eid_mbssid() [多BSSID]"],
                ["hostapd_eid_interworking() [Hotspot]"],
                ["hostapd_eid_mbo() [MBO]"],
                ["hostapd_eid_fils_indic() [FILS]"],
                ["hostapd_eid_owe_trans() [OWE]"],
                ["hostapd_eid_dpp_cc() [DPP]"],
            ]],
            ["hostapd_set_ap_params() [下发驱动]"],
        ]],
        ["handle_probe_req() [探测请求]", [
            ["ieee802_11_build_ap_params()"],
            ["hostapd_probe_resp_tx()"],
            ["sta_track_add() [站点跟踪]"],
        ]],
        ["ieee802_11_update_beacons() [更新Beacon]"],
    ]],

    ["7. DFS 信道管理", [
        ["hostapd_handle_dfs() [DFS入口]", [
            ["hostapd_dfs_start_cac()", [
                ["→ CAC监听期开始 (60s)"],
            ]],
            ["hostapd_dfs_complete_cac()", [
                ["→ 信道可用, 启动AP"],
            ]],
            ["hostapd_dfs_radar_detected()", [
                ["→ 停止Beacon"],
                ["hostapd_switch_channel()"],
                ["→ 切换到新信道"],
                ["→ 重新启动CAC"],
            ]],
            ["hostapd_dfs_nop_finished()", [
                ["→ 非占用期结束"],
                ["→ 信道可重新使用"],
            ]],
        ]],
        ["ACS 自动信道选择", [
            ["acs_init()"],
            ["acs_scan_complete()"],
            ["acs_pick_channel()"],
        ]],
    ]],

    ["8. 事件循环机制 (eloop)", [
        ["eloop_init() [初始化]"],
        ["eloop_run() [主循环]", [
            ["select() / epoll_wait() [阻塞等待]"],
            ["Socket读事件", [
                ["drv_callbacks → ieee802_11_mgmt()"],
                ["radius_client_receive()"],
                ["ctrl_iface_receive()"],
                ["l2_packet_receive()"],
            ]],
            ["超时事件", [
                ["ap_sta_timer() [STA超时]"],
                ["wpa_auth_sm_step() [WPA重传]"],
                ["accounting_sta_interim() [计费更新]"],
                ["sae_timer() [SAE重传]"],
                ["dfs_cac_timeout() [CAC超时]"],
            ]],
            ["信号事件", [
                ["SIGTERM → eloop_terminate()"],
                ["SIGHUP → hostapd_reload()"],
                ["SIGUSR1 → hostapd_dump_state()"],
            ]],
        ]],
        ["eloop_terminate() [退出循环]"],
        ["eloop_destroy() [释放资源]"],
    ]],

    ["9. WPS 配置流程", [
        ["wps_hostapd_init() [初始化]", [
            ["wps_registrar_init()"],
        ]],
        ["WPS PBC 按钮流程", [
            ["hostapd_wps_button_pushed()"],
            ["wps_registrar_button_pushed()"],
            ["→ 等待Enrollee连接"],
        ]],
        ["WPS PIN 流程", [
            ["hostapd_wps_add_pin()"],
            ["wps_registrar_add_pin()"],
        ]],
        ["EAP-WSC 交互", [
            ["eap_server_wsc_process()"],
            ["wps_process_msg()"],
            ["wps_build_msg()"],
            ["wps_registrar_process_msg()"],
        ]],
        ["WPS 完成", [
            ["wps_registrar_success()"],
            ["→ 派发网络凭据"],
            ["→ 配置STA"],
        ]],
    ]],

    ["10. 驱动回调流程", [
        ["drv_callbacks.c [驱动→hostapd]", [
            ["hostapd_handle_event()", [
                ["EVENT_RX_MGMT → ieee802_11_mgmt()"],
                ["EVENT_TX_STATUS → hostapd_tx_status()"],
                ["EVENT_ASSOC → hostapd_notif_assoc()"],
                ["EVENT_DISASSOC → hostapd_notif_disassoc()"],
                ["EVENT_EAPOL_RX → ieee802_1x_receive()"],
                ["EVENT_NEW_STA → hostapd_handle_new_sta()"],
            ]],
            ["DFS事件:", [
                ["EVENT_DFS_RADAR_DETECTED → hostapd_dfs_radar_detected()"],
                ["EVENT_DFS_CAC_FINISHED → hostapd_dfs_complete_cac()"],
                ["EVENT_DFS_NOP_FINISHED → hostapd_dfs_nop_finished()"],
            ]],
        ]],
    ]],

    ["11. 密码学调用链", [
        ["WPA四次握手密码学", [
            ["wpa_derive_ptk()", [
                ["sha256_prf() / sha384_prf() / sha512_prf()"],
                ["hmac_sha256() / hmac_sha384()"],
            ]],
            ["wpa_eapol_key_mic()", [
                ["hmac_sha1() [HMAC-SHA1]"],
                ["hmac_sha256() [HMAC-SHA256]"],
                ["hmac_sha384() [HMAC-SHA384]"],
            ]],
            ["aes_unwrap() / aes_wrap() [GTK加解密]"],
        ]],
        ["SAE 密码学", [
            ["crypto_ec_point_mul() [椭圆曲线乘法]"],
            ["crypto_ec_point_add() [椭圆曲线加法]"],
            ["crypto_bignum_mod() [大整数模运算]"],
        ]],
        ["EAP-TLS 密码学", [
            ["tls_connection_handshake()"],
            ["crypto_public_key_import() [RSA]"],
            ["crypto_ec_key_verify_signature() [EC]"],
        ]],
        ["OWE 密码学", [
            ["crypto_ecdh_init() [ECDH]"],
            ["crypto_ecdh_set_peerkey()"],
            ["sha256_vector() / sha384_vector()"],
        ]],
    ]],

    ["12. 站点生命周期", [
        ["STA 发现", [
            ["handle_probe_req()"],
            ["sta_track_add()"],
        ]],
        ["STA 认证", [
            ["handle_auth()"],
            ["ap_sta_add() → 创建sta_info"],
        ]],
        ["STA 关联", [
            ["handle_assoc()"],
            ["hostapd_get_aid()"],
            ["wpa_auth_sta_associated()"],
            ["ieee802_1x_new_station()"],
        ]],
        ["STA 密钥协商", [
            ["wpa_sm_step() [四次握手]"],
            ["eapol_auth_step() [802.1X]"],
        ]],
        ["STA 授权", [
            ["ieee802_1x_set_sta_authorized()"],
            ["ap_sta_set_authorized()"],
            ["hostapd_sta_set_authorized() [驱动]"],
        ]],
        ["STA 断开", [
            ["handle_deauth() / handle_disassoc()"],
            ["wpa_auth_sta_deinit()"],
            ["ieee802_1x_free_station()"],
            ["accounting_sta_stop()"],
            ["ap_sta_free() → 释放sta_info"],
        ]],
    ]],
]];

// Build XML
const ts = Date.now().toString();
const sheetId = gid();
const rootId = gid();

let childrenXml = '';
for (const branch of mindmap[1]) {
    childrenXml += buildTopic(branch);
}

const contentXml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<xmap-content xmlns="urn:xmind:xmap:xmlns:content:2.0" xmlns:fo="http://www.w3.org/1999/XSL/Format" xmlns:svg="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:xlink="http://www.w3.org/1999/xlink" timestamp="${ts}" version="2.0">
<sheet id="${sheetId}" timestamp="${ts}">
<title>hostapd函数调用流程</title>
<topic id="${rootId}" timestamp="${ts}" structure-class="org.xmind.ui.map.unbalanced">
<title>${esc(mindmap[0])}</title>
<children>
<topics type="attached">
${childrenXml}
</topics>
</children>
</topic>
</sheet>
</xmap-content>`;

const metaXml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<meta xmlns="urn:xmind:xmap:xmlns:meta:2.0" version="2.0">
<Author>hostapd-analyzer</Author>
<Createtime>${ts}</Createtime>
<Creator>xmind</Creator>
<Version>3.7.0</Version>
</meta>`;

const manifestXml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<manifest xmlns="urn:xmind:xmap:xmlns:manifest:1.0">
<file-entry path="content.xml"/>
<file-entry path="meta.xml"/>
<file-entry path="manifest.xml"/>
<file-entry path="styles.xml"/>
</manifest>`;

// ============================================================
// ZIP generation using Node.js built-in zlib (no dependencies)
// ============================================================

function crc32(buf) {
    let crc = 0xFFFFFFFF;
    const table = new Int32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let j = 0; j < 8; j++) {
            c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[i] = c;
    }
    for (let i = 0; i < buf.length; i++) {
        crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}


const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<xmap-styles xmlns="urn:xmind:xmap:xmlns:style:2.0" version="2.0">
<styles>
<style id="default-style">
<topic-properties svg:fill="#ffffff"/>
</style>
</styles>
</xmap-styles>`;
function createZip(files) {
    const entries = [];
    let offset = 0;

    for (const [name, content] of files) {
        const data = Buffer.from(content, 'utf-8');
        const compressed = zlib.deflateRawSync(data);
        const crc = crc32(data);

        // Local file header
        const header = Buffer.alloc(30);
        header.writeUInt32LE(0x04034b50, 0);  // signature
        header.writeUInt16LE(20, 4);           // version needed
        header.writeUInt16LE(0, 6);            // flags
        header.writeUInt16LE(8, 8);            // compression: deflate
        header.writeUInt16LE(0, 10);           // mod time
        header.writeUInt16LE(0, 12);           // mod date
        header.writeUInt32LE(crc, 14);         // crc32
        header.writeUInt32LE(compressed.length, 18); // compressed size
        header.writeUInt32LE(data.length, 22);       // uncompressed size
        header.writeUInt16LE(name.length, 26);       // filename length
        header.writeUInt16LE(0, 28);                 // extra field length

        entries.push({
            name,
            header,
            nameBuf: Buffer.from(name, 'utf-8'),
            compressed,
            crc,
            uncompressedSize: data.length,
            offset
        });

        offset += header.length + name.length + compressed.length;
    }

    const parts = [];

    // Write local file entries
    for (const e of entries) {
        parts.push(e.header, e.nameBuf, e.compressed);
    }

    // Central directory
    const centralDirOffset = offset;
    let centralDirSize = 0;

    for (const e of entries) {
        const cd = Buffer.alloc(46);
        cd.writeUInt32LE(0x02014b50, 0);      // signature
        cd.writeUInt16LE(20, 4);               // version made by
        cd.writeUInt16LE(20, 6);               // version needed
        cd.writeUInt16LE(0, 8);                // flags
        cd.writeUInt16LE(8, 10);               // compression: deflate
        cd.writeUInt16LE(0, 12);               // mod time
        cd.writeUInt16LE(0, 14);               // mod date
        cd.writeUInt32LE(e.crc, 16);           // crc32
        cd.writeUInt32LE(e.compressed.length, 20); // compressed size
        cd.writeUInt32LE(e.uncompressedSize, 24);  // uncompressed size
        cd.writeUInt16LE(e.name.length, 28);        // filename length
        cd.writeUInt16LE(0, 30);                    // extra field length
        cd.writeUInt16LE(0, 32);                    // file comment length
        cd.writeUInt16LE(0, 34);                    // disk number start
        cd.writeUInt16LE(0, 36);                    // internal file attrs
        cd.writeUInt32LE(0, 38);                    // external file attrs
        cd.writeUInt32LE(e.offset, 42);             // relative offset

        parts.push(cd, e.nameBuf);
        centralDirSize += cd.length + e.name.length;
    }

    // End of central directory
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);        // signature
    eocd.writeUInt16LE(0, 4);                  // disk number
    eocd.writeUInt16LE(0, 6);                  // disk with central dir
    eocd.writeUInt16LE(entries.length, 8);     // entries on this disk
    eocd.writeUInt16LE(entries.length, 10);    // total entries
    eocd.writeUInt32LE(centralDirSize, 12);    // central dir size
    eocd.writeUInt32LE(centralDirOffset, 16);  // central dir offset
    eocd.writeUInt16LE(0, 20);                 // comment length

    parts.push(eocd);

    return Buffer.concat(parts);
}

// Generate the XMind file
const zipBuffer = createZip([
    ['content.xml', contentXml],
    ['meta.xml', metaXml],
    ['styles.xml', stylesXml],
    ['manifest.xml', manifestXml],
]);

const outputPath = path.join(__dirname, 'hostapd_call_flow.xmind');
fs.writeFileSync(outputPath, zipBuffer);

console.log(`XMind file generated: ${outputPath}`);
console.log(`Total topics: ${idCounter}`);
console.log(`File size: ${zipBuffer.length} bytes`);
