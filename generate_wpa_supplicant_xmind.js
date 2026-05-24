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
    "wpa_supplicant-2.11 函数调用流程", [

    ["1. 程序启动与初始化", [
        ["main(argc, argv) [main.c]", [
            ["os_program_init() — OS初始化"],
            ["wpa_supplicant_fd_workaround() — fd修复"],
            ["参数解析 -D/-i/-c/-C/-N/-m/-B"],
            ["wpa_supplicant_init(&params) [核心初始化]", [
                ["wpa_supplicant_global_init() [全局初始化]", [
                    ["eloop_init() [事件循环初始化]"],
                    ["random_init() [随机数初始化]"],
                    ["wpa_debug_init() [日志初始化]"],
                    ["eap_peer_register_methods() [注册EAP方法]"],
                    ["eap_server_register_methods()"],
                    ["注册信号: SIGTERM/SIGINT/SIGHUP"],
                ]],
                ["wpa_supplicant_init_iface() [接口初始化]", [
                    ["wpa_config_read() [读取配置文件]"],
                    ["wpa_supplicant_set_driver() [设置驱动]"],
                ]],
            ]],
            ["fst_global_init() [FST初始化]"],
            ["wpa_supplicant_add_iface(global, &ifaces[i]) [添加网络接口]", [
                ["wpa_supplicant_init_iface() [接口初始化]", [
                    ["wpa_supplicant_init_eapol() [EAPoL初始化]", [
                        ["eapol_sm_init() [EAPoL状态机]"],
                    ]],
                    ["wpa_sm_init() [WPA状态机初始化]"],
                    ["wpa_drv_init() [驱动初始化]", [
                        ["→ driver_nl80211 init"],
                        ["→ wpa_drv_get_capa()"],
                    ]],
                ]],
                ["wpa_supplicant_set_state(..., DISCONNECTED)"],
            ]],
            ["wpa_supplicant_run(global) [进入主循环]", [
                ["eloop_run() [事件驱动主循环]", [
                    ["select()/epoll_wait() [阻塞等待事件]"],
                ]],
            ]],
        ]],
    ]],

    ["2. WiFi连接流程 (SME状态机)", [
        ["wpas_start_assoc_cb() [sme.c - 开始连接]", [
            ["wpa_supplicant_associate() [发起关联]", [
                ["① 扫描阶段", [
                    ["wpa_supplicant_req_scan() [请求扫描]", [
                        ["wpa_supplicant_scan()", [
                            ["wpa_drv_scan() → nl80211_scan"],
                            ["wpas_scan_result_open()"],
                        ]],
                    ]],
                    ["wpa_supplicant_select_bss() [选择最佳BSS]", [
                        ["wpa_bss_get() [获取BSS列表]"],
                        ["wpas_valid_bss_ssid() [验证BSS合法性]"],
                        ["wpa_scan_res_match() [匹配评分]"],
                    ]],
                ]],
                ["② 认证阶段", [
                    ["wpa_drv_authenticate() → driver_nl80211", [
                        ["nl80211_authenticate()"],
                    ]],
                    ["EVENT_AUTH → wpa_sm_step()"],
                    ["SAE认证 (WPA3):", [
                        ["sme_sae_auth()"],
                        ["sae_set_group() [选择DH组]"],
                        ["sae_prepare_commit() [生成Commit]"],
                        ["sae_process_commit() [验证Commit]"],
                        ["sae_derive_keys() [派生密钥]"],
                    ]],
                ]],
                ["③ 关联阶段", [
                    ["wpa_supplicant_req_assoc() [发起关联请求]", [
                        ["wpas_populate_assoc_ies() [构建IE]"],
                        ["wpa_sm_set_assoc_ie()"],
                        ["wpa_drv_associate() → nl80211_associate()"],
                    ]],
                    ["EVENT_ASSOC → wpas_notify_assoc()"],
                ]],
                ["④ 密钥协商阶段", [
                    ["wpa_sm_notify_assoc() → 触发4次握手"],
                    ["EAPoL认证 (Enterprise):", [
                        ["eapol_sm_notify_config()"],
                        ["eapol_sm_step() → EAP交换"],
                    ]],
                ]],
                ["⑤ 完成 → wpa_supplicant_set_state(COMPLETED)"],
            ]],
        ]],
    ]],

    ["3. WPA/WPA2/WPA3 四次握手 (Supplicant侧)", [
        ["wpa_sm_step() [rsn_supp/wpa.c - 状态机驱动]", [
            ["① RECV Msg1/4 (ANonce)", [
                ["wpa_supplicant_key_request()"],
                ["wpa_sm_start()"],
                ["wpa_supplicant_send_msg2() [生成SNonce]", [
                    ["wpa_derive_ptk() [派生PTK]", [
                        ["sha256_prf() / sha384_prf()"],
                        ["hmac_sha256()"],
                    ]],
                    ["wpa_eapol_key_send() → EAPoL Msg2"],
                ]],
            ]],
            ["② RECV Msg3/4 (ANonce+MIC+GTK)", [
                ["wpa_sm_rx_eapol()"],
                ["wpa_verify_key_mic() [验证MIC]"],
                ["wpa_supplicant_install_gtk() [安装GTK]", [
                    ["aes_unwrap() [解密GTK]"],
                ]],
                ["wpa_supplicant_install_ptk() [安装PTK]"],
                ["wpa_supplicant_send_msg4() → EAPoL Msg4"],
            ]],
            ["③ 完成", [
                ["wpa_sm_set_state(WPA_COMPLETED)"],
                ["wpa_sm_set_rx_replay_ctr()"],
                ["pmksa_cache_add() [缓存PMKSA]"],
            ]],
            ["④ 组密钥更新 (2-way handshake)", [
                ["wpa_sm_rx_eapol(Group Key)"],
                ["wpa_supplicant_install_gtk()"],
                ["wpa_supplicant_send_eapol(确认)"],
            ]],
        ]],
        ["802.11r FT 快速漫游", [
            ["wpa_ft_prepare_auth_request()"],
            ["wpa_ft_process_response()"],
            ["wpa_ft_install_ptk()"],
        ]],
        ["WPA3-SAE 握手", [
            ["sme_sae_auth()"],
            ["sae_derive_keys()"],
            ["→ 转入四次握手流程"],
        ]],
        ["OWE 增强开放网络", [
            ["wpas_update_owe_connect_params()"],
            ["crypto_ecdh_init()"],
            ["crypto_ecdh_set_peerkey()"],
            ["→ ECDH密钥派生 → 转入关联"],
        ]],
    ]],

    ["4. EAP认证流程 (Supplicant侧)", [
        ["eapol_sm_step() [eapol_supp_sm.c - 状态机]", [
            ["EAP Request/Response交换", [
                ["eap_peer_sm_step() [eap.c - EAP状态机]", [
                    ["EAP方法分发:", [
                        ["eap_peer_tls_process() [EAP-TLS]"],
                        ["eap_peer_peap_process() [EAP-PEAP]", [
                            ["phase1: TLS握手"],
                            ["phase2: MSCHAPv2/GTC"],
                        ]],
                        ["eap_peer_ttls_process() [EAP-TTLS]"],
                        ["eap_peer_sim_process() [EAP-SIM]"],
                        ["eap_peer_aka_process() [EAP-AKA]"],
                        ["eap_peer_fast_process() [EAP-FAST]"],
                        ["eap_peer_teap_process() [EAP-TEAP]"],
                        ["eap_peer_pwd_process() [EAP-PWD]"],
                        ["eap_peer_eke_process() [EAP-EKE]"],
                        ["eap_peer_ikev2_process() [EAP-IKEv2]"],
                        ["eap_mschapv2_process() [MSCHAPv2]"],
                        ["eap_peer_leap_process() [LEAP]"],
                        ["eap_peer_md5_process() [MD5]"],
                        ["eap_peer_gtc_process() [GTC]"],
                        ["eap_peer_otp_process() [OTP]"],
                    ]],
                    ["eap_get_config() [获取EAP配置]"],
                ]],
            ]],
            ["EAP Success/Failure", [
                ["→ 成功: eapol_sm_notify_eap_success()"],
                ["→ 失败: eapol_sm_notify_eap_fail()"],
            ]],
        ]],
    ]],

    ["5. 扫描引擎 (scan.c)", [
        ["wpa_supplicant_req_scan() [请求扫描]", [
            ["wpa_supplicant_scan() [执行扫描]", [
                ["wpa_supplicant_trigger_scan()", [
                    ["wpa_drv_scan() → driver_nl80211_scan()"],
                ]],
                ["wpa_supplicant_req_sched_scan() [调度扫描]"],
            ]],
        ]],
        ["wpas_notify_scan_done() [扫描完成回调]", [
            ["wpa_bss_update_start()"],
            ["wpa_bss_update_scan_res() [更新BSS列表]"],
            ["wpa_bss_update_end()"],
            ["wpa_supplicant_select_bss() [选择网络]"],
        ]],
        ["wpas_notify_scan_results() [扫描结果]", [
            ["wpa_scan_res_match() [匹配评分]"],
            ["wpa_supplicant_connect() [发起连接]"],
        ]],
        ["后台扫描 bgscan", [
            ["bgscan_simple_notify_scan()"],
            ["bgscan_learn_notify_scan()"],
            ["bgscan_notify_signal_change()"],
        ]],
        ["自动扫描 autoscan", [
            ["autoscan_exponential_get_params()"],
            ["autoscan_periodic_get_params()"],
        ]],
    ]],

    ["6. 事件处理 (events.c)", [
        ["wpa_supplicant_event() [事件分发]", [
            ["EVENT_ASSOC [关联完成]", [
                ["wpa_supplicant_set_state(ASSOCIATED)"],
                ["wpa_sm_notify_assoc()"],
                ["wpas_notify_assoc()"],
                ["wpa_supplicant_initiate_eapol()"],
            ]],
            ["EVENT_DISASSOC [去关联]", [
                ["wpa_supplicant_mark_disassoc()"],
                ["wpa_sm_notify_disassoc()"],
                ["eapol_sm_notify_portValid(FALSE)"],
                ["wpa_supplicant_set_state(DISCONNECTED)"],
                ["wpas_connection_failed()"],
            ]],
            ["EVENT_AUTH [认证完成]", [
                ["sme_event_auth()"],
            ]],
            ["EVENT_DEAUTH [去认证]", [
                ["sme_event_disassoc()"],
            ]],
            ["EVENT_EAPOL_RX [收到EAPoL]", [
                ["wpa_sm_rx_eapol() [→ WPA处理]"],
                ["eapol_sm_rx_eapol() [→ EAPoL处理]"],
            ]],
            ["EVENT_SCAN_RESULTS [扫描结果]", [
                ["wpas_notify_scan_results()"],
            ]],
            ["EVENT_BSS_ADDED/REMOVED", [
                ["wpas_notify_bss_added()"],
                ["wpas_notify_bss_removed()"],
            ]],
            ["EVENT_NETWORK_NOT_FOUND", [
                ["wpas_network_not_found()"],
            ]],
            ["EVENT_SIGNAL_CHANGE", [
                ["bgscan_notify_signal_change()"],
                ["wpas_notify_signal_change()"],
            ]],
            ["EVENT_CH_SWITCH [信道切换]", [
                ["wpas_handle_ch_switch()"],
            ]],
            ["EVENT_CONNECT_FAILED_REASON", [
                ["wpas_connection_failed()"],
            ]],
        ]],
    ]],

    ["7. WPS配置流程 (wps_supplicant.c)", [
        ["wpas_wps_init() [WPS初始化]"],
        ["WPS PBC按钮", [
            ["wpas_wps_start_pbc()"],
            ["→ 扫描WPS AP"],
            ["→ 关联＋EAP-WSC认证"],
        ]],
        ["WPS PIN (Enrollee)", [
            ["wpas_wps_start_pin()"],
            ["→ 读取PIN / 生成PIN"],
        ]],
        ["WPS PIN (Registrar)", [
            ["wpas_wps_start_reg_pin()"],
        ]],
        ["EAP-WSC 交互", [
            ["eap_peer_wsc_process()"],
            ["wps_process_msg()"],
            ["wps_build_eap_msg()"],
        ]],
        ["WPS 完成", [
            ["wpas_wps_ssid_bss_match()"],
            ["wpa_config_update_psk()"],
            ["→ wpa_supplicant_connect()"],
        ]],
    ]],

    ["8. P2P/Wi-Fi Direct (p2p_supplicant.c)", [
        ["P2P Device 发现", [
            ["wpas_p2p_init()"],
            ["p2p_find() [扫描P2P设备]", [
                ["p2p_scan_res_handler()"],
                ["p2p_dev_disc_resp()"],
            ]],
            ["wpas_p2p_listen() [Listen状态]"],
        ]],
        ["P2P GO协商 (Group Owner)", [
            ["wpas_p2p_connect()", [
                ["p2p_connect()"],
                ["→ GO Negotiation Request/Response"],
                ["→ GO Negotiation Confirmation"],
            ]],
            ["wpas_p2p_group_add() [创建P2P组]"],
            ["wpas_go_neg_completed() [协商完成]", [
                ["→ 切换为AP模式"],
                ["→ WPS provisioning"],
            ]],
        ]],
        ["P2P Invitation", [
            ["wpas_p2p_invite()"],
            ["p2p_invite()"],
            ["p2p_invitation_process_resp()"],
        ]],
        ["P2P Service Discovery", [
            ["wpas_p2p_sd_request()"],
            ["wpas_p2p_sd_response()"],
        ]],
        ["P2P 持久组", [
            ["wpas_p2p_persistent_group()"],
            ["wpas_p2p_add_persistent_group_client()"],
        ]],
    ]],

    ["9. 控制接口 (ctrl_iface.c)", [
        ["wpa_supplicant_ctrl_iface_init() [初始化]"],
        ["UNIX socket / UDP / Named Pipe"],
        ["命令处理 wpa_supplicant_ctrl_iface_process()", [
            ["SCAN → wpa_supplicant_req_scan()"],
            ["SCAN_RESULTS → wpa_scan_results()"],
            ["LIST_NETWORKS → wpa_config_list_networks()"],
            ["ADD_NETWORK → wpa_config_add_network()"],
            ["SET_NETWORK → wpa_config_set_network()"],
            ["ENABLE_NETWORK → wpa_supplicant_enable_network()"],
            ["DISABLE_NETWORK → wpa_supplicant_disable_network()"],
            ["REMOVE_NETWORK → wpa_config_remove_network()"],
            ["SELECT_NETWORK → wpa_supplicant_select_network()"],
            ["STATUS → wpa_supplicant_ctrl_iface_status()"],
            ["SIGNAL_POLL → wpa_drv_signal_poll()"],
            ["BSS → wpa_supplicant_ctrl_iface_bss()"],
            ["RECONNECT → wpa_supplicant_req_scan()"],
            ["DISCONNECT → wpa_supplicant_deauthenticate()"],
            ["GET_CAPABILITY → wpa_supplicant_ctrl_iface_get_capability()"],
            ["WPS_PBC → wpas_wps_start_pbc()"],
            ["WPS_PIN → wpas_wps_start_pin()"],
            ["P2P_FIND → wpas_p2p_find()"],
            ["P2P_CONNECT → wpas_p2p_connect()"],
            ["SAVE_CONFIG → wpa_config_write()"],
            ["TERMINATE → eloop_terminate()"],
        ]],
        ["D-Bus接口 (通知)", [
            ["wpas_notify_state_changed()"],
            ["wpas_notify_network_changed()"],
            ["wpas_notify_scan_done()"],
            ["wpas_notify_bss_added()"],
            ["wpas_notify_blob_added()"],
        ]],
    ]],

    ["10. 驱动接口层 (driver_nl80211)", [
        ["driver_nl80211.c [核心Linux驱动]", [
            ["wpa_driver_nl80211_init() [驱动初始化]", [
                ["nl80211_create_socket()"],
                ["nl80211_get_capabilities()"],
            ]],
            ["wpa_driver_nl80211_scan() [扫描]", [
                ["nl80211_send_scan_request()"],
                ["→ NL80211_CMD_TRIGGER_SCAN"],
            ]],
            ["wpa_driver_nl80211_associate() [关联]", [
                ["nl80211_send_assoc_request()"],
                ["→ NL80211_CMD_ASSOCIATE"],
            ]],
            ["wpa_driver_nl80211_authenticate() [认证]", [
                ["→ NL80211_CMD_AUTHENTICATE"],
            ]],
            ["nl80211_event_handler() [事件接收]", [
                ["EVENT_ASSOC → 转发 wpa_supplicant_event()"],
                ["EVENT_DISASSOC → 转发 wpa_supplicant_event()"],
                ["EVENT_AUTH → 转发"],
                ["EVENT_EAPOL_RX → 转发"],
            ]],
            ["wpa_driver_nl80211_set_key() [安装密钥]"],
            ["wpa_driver_nl80211_set_ap() [AP模式配置]"],
            ["wpa_driver_nl80211_send_eapol() [发送EAPoL]"],
        ]],
        ["其他驱动支持", [
            ["driver_wext.c [Wireless Extensions]"],
            ["driver_wired.c [有线802.1X]"],
            ["driver_bsd.c [FreeBSD/OpenBSD]"],
            ["driver_ndis.c [Windows NDIS]"],
            ["driver_none.c [无驱动/null]"],
        ]],
    ]],

    ["11. 密码学调用链", [
        ["四次握手密码学", [
            ["wpa_derive_ptk() → sha256_prf()"],
            ["wpa_eapol_key_mic() → hmac_sha1/sha256/sha384()"],
            ["aes_unwrap() / aes_wrap() [GTK]"],
            ["随机数: random_get_bytes()"],
        ]],
        ["SAE密码学 (WPA3)", [
            ["crypto_ec_point_mul() [EC乘法]"],
            ["crypto_ec_point_add() [EC加法]"],
            ["crypto_bignum_mod() [大数运算]"],
            ["crypto_ec_key_verify_signature()"],
        ]],
        ["OWE密码学", [
            ["crypto_ecdh_init() [ECDH]"],
            ["crypto_ecdh_set_peerkey()"],
            ["sha256_vector() / sha384_vector()"],
        ]],
        ["EAP-TLS密码学", [
            ["tls_connection_init()"],
            ["tls_connection_handshake() [TLS握手]"],
            ["crypto_public_key_import() [RSA证书]"],
        ]],
        ["DPP密码学", [
            ["dpp_bootstrap_key_der()"],
            ["dpp_derive_k1() → HKDF-SHA256"],
            ["dpp_ecdh() [DPP ECDH]"],
        ]],
    ]],

    ["12. AP模式 (wpa_supplicant作AP)", [
        ["wpa_supplicant_create_ap() [ap.c]", [
            ["wpa_supplicant_conf_ap() [配置AP参数]"],
            ["hostapd_init() [初始化AP核心]"],
            ["hostapd_setup_interface() [设置接口]", [
                ["hostapd_select_hw_mode()"],
                ["hostapd_setup_bss()"],
                ["ieee802_11_set_beacon()"],
                ["wpa_init() [WPA Authenticator]"],
                ["ieee802_1x_init() [802.1X Server]"],
            ]],
            ["P2P Group Owner 使用此路径"],
        ]],
        ["wpa_supplicant_ap_deinit() [停止AP]"],
    ]],

    ["13. Mesh网络 (mesh.c + mesh_mpm.c)", [
        ["wpas_mesh_init() [Mesh初始化]", [
            ["mesh_mpm_init() [Peer管理初始化]"],
            ["mesh_rsn_init() [Mesh安全初始化]"],
        ]],
        ["Mesh Peering", [
            ["mesh_mpm_plink_action_send()"],
            ["mesh_mpm_plink_action_recv()"],
            ["wpa_mesh_peer_add()"],
            ["wpa_mesh_peer_remove()"],
        ]],
        ["Mesh RSN", [
            ["mesh_rsn_auth_sae_sta() [SAE认证]"],
            ["mesh_rsn_protect_frame() [加密帧]"],
        ]],
    ]],

    ["14. 漫游与网间互通", [
        ["WNM (Wireless Network Mgmt)", [
            ["wnm_scan_process() [BSS Transition]"],
            ["wnm_send_bss_transition_mgmt_query()"],
            ["ieee802_11_rx_wnm_notif_req()"],
        ]],
        ["Hotspot 2.0 / Passpoint", [
            ["hs20_init() [hs20_supplicant.c]"],
            ["interworking_select() [interworking.c]", [
                ["wpas_interworking_select()"],
                ["wpas_build_anqp_query() [ANQP查询]"],
                ["wpas_interworking_process_anqp_resp()"],
            ]],
        ]],
        ["MBO (Multi Band Operation)", [
            ["wpas_mbo_scan()"],
            ["wpas_mbo_update_cell_capa()"],
        ]],
    ]],

    ["15. 事件循环 (eloop) 与生命周期", [
        ["程序生命周期", [
            ["main() → init → run → deinit"],
            ["wpa_supplicant_global_init()"],
            ["eloop_run() [主循环 → 事件驱动]"],
            ["wpa_supplicant_deinit() [清理退出]"],
        ]],
        ["eloop事件循环", [
            ["select()/epoll_wait() [阻塞]"],
            ["Socket读事件:", [
                ["驱动事件 → wpa_supplicant_event()"],
                ["EAPoL包 → wpa_sm_rx_eapol()"],
                ["控制命令 → wpa_supplicant_ctrl_iface_receive()"],
                ["L2包 → l2_packet_receive()"],
            ]],
            ["超时事件:", [
                ["认证超时 → wpa_supplicant_timeout()"],
                ["WPA超时重传 → wpa_sm_step()"],
                ["扫描超时 → wpa_supplicant_scan_timeout()"],
                ["后台扫描触发 → bgscan_timeout()"],
                ["信号超时 → wpas_verify_ssid_beacon()"],
            ]],
            ["信号事件:", [
                ["SIGTERM/SIGINT → 终止"],
                ["SIGHUP → wpa_supplicant_reconfig()"],
            ]],
        ]],
        ["接口生命周期", [
            ["wpa_supplicant_add_iface() [添加]"],
            ["wpa_supplicant_remove_iface() [移除]"],
            ["状态: DISCONNECTED → SCANNING → ASSOCIATING → ASSOCIATED → COMPLETED"],
        ]],
    ]],

    ["16. wpa_supplicant vs hostapd 架构对比", [
        ["相同点 — 共享 src/ 代码", [
            ["src/common/ — 公共定义、DPP、SAE、WPA公共"],
            ["src/crypto/ — 完全相同的密码学库"],
            ["src/drivers/ — 完全相同的驱动层"],
            ["src/eap_common/ — 相同的EAP基础方法"],
            ["src/eap_peer/ — EAP客户端方法 (wpa_s用)"],
            ["src/eap_server/ — EAP服务器方法 (hostapd用)"],
            ["src/eapol_supp/ — EAPoL客户端状态机 (wpa_s用)"],
            ["src/eapol_auth/ — EAPoL认证者状态机 (hostapd用)"],
            ["src/rsn_supp/ — WPA客户端状态机 (wpa_s用)"],
            ["src/p2p/ — P2P核心逻辑"],
            ["src/wps/ — WPS核心逻辑"],
            ["src/radius/ — RADIUS客户端/服务器"],
            ["src/tls/ — 内部TLS实现"],
            ["src/utils/ — 相同的工具函数库"],
            ["src/l2_packet/ — 相同的L2包接口"],
            ["src/pae/ — MACsec"],
            ["src/pasn/ — PASN"],
            ["src/fst/ — Fast Session Transfer"],
        ]],
        ["wpa_supplicant 独有", [
            ["wpa_supplicant/ — 客户端守护进程代码"],
            ["main.c — 客户端入口"],
            ["wpa_supplicant.c — 客户端核心 (~267KB)"],
            ["events.c — 客户端事件处理 (~195KB)"],
            ["scan.c — 扫描引擎 (~107KB)"],
            ["sme.c — 连接状态机 (~106KB)"],
            ["ctrl_iface.c — 控制接口 (~356KB) 最大文件"],
            ["p2p_supplicant.c — P2P客户端 (~296KB)"],
            ["bss.c — BSS/AP信息管理"],
            ["bgscan.c — 后台扫描 (客户端特有)"],
            ["autoscan.c — 自动扫描 (客户端特有)"],
            ["interworking.c — 网络选择/ANQP"],
            ["hs20_supplicant.c — Hotspot 2.0客户端"],
            ["mesh.c — Mesh网络客户端"],
            ["ap.c — 客户端内嵌AP模式 (P2P GO)"],
            ["wpa_cli.c — 命令行控制工具"],
            ["wpa_passphrase.c — 密码工具"],
            ["eapol_test.c — EAPoL测试工具"],
            ["角色: STA / P2P-Client / P2P-GO / Mesh"],
        ]],
        ["hostapd 独有", [
            ["hostapd/ — 接入点守护进程代码"],
            ["main.c — AP入口"],
            ["src/ap/ — AP核心逻辑 (~50文件)"],
            ["  hostapd.c — AP核心 (~125KB)"],
            ["  ieee802_11.c — 802.11管理帧处理 (~233KB)"],
            ["  beacon.c — Beacon构建/发送 (~76KB)"],
            ["  wpa_auth.c — WPA认证者 (~198KB)"],
            ["  ieee802_1x.c — 802.1X认证者 (~87KB)"],
            ["  sta_info.c — 站点信息管理 (~51KB)"],
            ["  ap_drv_ops.c — AP驱动操作 (~34KB)"],
            ["  drv_callbacks.c — 驱动回调 (~77KB)"],
            ["  dfs.c — DFS动态频率选择 (~45KB)"],
            ["  acs.c — 自动信道选择 (~44KB)"],
            ["  ap_config.c — AP配置"],
            ["  vlan*.c — VLAN支持"],
            ["  accounting.c — RADIUS计费"],
            ["  preauth_auth.c — 预认证"],
            ["hostapd_cli.c — 命令行管理工具"],
            ["hlr_auc_gw.c — HLR/AuC网关 (SIM认证)"],
            ["角色: AP / 认证者 / RADIUS客户端"],
        ]],
        ["核心差异总结", [
            ["角色差异:", [
                ["wpa_supplicant = STA/客户端 角色"],
                ["hostapd = AP/接入点 角色"],
                ["wpa_supplicant也支持P2P GO + Mesh + AP模式"],
            ]],
            ["状态机差异:", [
                ["wpa_s: eapol_supp + rsn_supp (客户端侧)"],
                ["hostapd: eapol_auth + wpa_auth (服务端侧)"],
                ["wpa_s: SME连接状态机 (扫描→认证→关联→4次握手)"],
                ["hostapd: 无SME, 被动等待客户端连接"],
            ]],
            ["功能差异:", [
                ["wpa_s: 主动扫描/选择网络 (scan.c)"],
                ["hostapd: Beacon广播/被动响应 (beacon.c)"],
                ["wpa_s: 后台扫描+漫游决策"],
                ["hostapd: DFS+CAC信道管理"],
                ["wpa_s: 网络配置管理(config.c ~144KB)"],
                ["hostapd: 站点管理+VLAN+计费"],
                ["wpa_s: P2P设备发现/GO协商"],
                ["hostapd: 多BSSID/MBSSID支持"],
            ]],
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
<title>wpa_supplicant函数调用流程</title>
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
<Author>wpa_supplicant-analyzer</Author>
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

// ZIP generation using Node.js built-in zlib (no dependencies)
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

        const header = Buffer.alloc(30);
        header.writeUInt32LE(0x04034b50, 0);
        header.writeUInt16LE(20, 4);
        header.writeUInt16LE(0, 6);
        header.writeUInt16LE(8, 8);
        header.writeUInt16LE(0, 10);
        header.writeUInt16LE(0, 12);
        header.writeUInt32LE(crc, 14);
        header.writeUInt32LE(compressed.length, 18);
        header.writeUInt32LE(data.length, 22);
        header.writeUInt16LE(name.length, 26);
        header.writeUInt16LE(0, 28);

        entries.push({ name, header, nameBuf: Buffer.from(name, 'utf-8'), compressed, crc, uncompressedSize: data.length, offset });
        offset += header.length + name.length + compressed.length;
    }

    const parts = [];
    for (const e of entries) {
        parts.push(e.header, e.nameBuf, e.compressed);
    }

    const centralDirOffset = offset;
    let centralDirSize = 0;

    for (const e of entries) {
        const cd = Buffer.alloc(46);
        cd.writeUInt32LE(0x02014b50, 0);
        cd.writeUInt16LE(20, 4);
        cd.writeUInt16LE(20, 6);
        cd.writeUInt16LE(0, 8);
        cd.writeUInt16LE(8, 10);
        cd.writeUInt16LE(0, 12);
        cd.writeUInt16LE(0, 14);
        cd.writeUInt32LE(e.crc, 16);
        cd.writeUInt32LE(e.compressed.length, 20);
        cd.writeUInt32LE(e.uncompressedSize, 24);
        cd.writeUInt16LE(e.name.length, 28);
        cd.writeUInt16LE(0, 30);
        cd.writeUInt16LE(0, 32);
        cd.writeUInt16LE(0, 34);
        cd.writeUInt16LE(0, 36);
        cd.writeUInt32LE(0, 38);
        cd.writeUInt32LE(e.offset, 42);

        parts.push(cd, e.nameBuf);
        centralDirSize += cd.length + e.name.length;
    }

    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(entries.length, 8);
    eocd.writeUInt16LE(entries.length, 10);
    eocd.writeUInt32LE(centralDirSize, 12);
    eocd.writeUInt32LE(centralDirOffset, 16);
    eocd.writeUInt16LE(0, 20);

    parts.push(eocd);
    return Buffer.concat(parts);
}

const zipBuffer = createZip([
    ['content.xml', contentXml],
    ['meta.xml', metaXml],
    ['styles.xml', stylesXml],
    ['manifest.xml', manifestXml],
]);

const outputPath = path.join(__dirname, 'wpa_supplicant_call_flow.xmind');
fs.writeFileSync(outputPath, zipBuffer);

console.log(`XMind file generated: ${outputPath}`);
console.log(`Total topics: ${idCounter}`);
console.log(`File size: ${zipBuffer.length} bytes`);
