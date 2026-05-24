#!/usr/bin/env python3
"""Generate XMind mind map for hostapd-2.11 function call flows."""
import zipfile
import time
import html
import os

_id_counter = 0

def gid():
    global _id_counter
    _id_counter += 1
    return f"t{_id_counter}"

def esc(text):
    return html.escape(str(text), quote=False)

def build_topic(node):
    if isinstance(node, str):
        title, children = node, []
    elif isinstance(node, tuple):
        title = node[0]
        children = node[1] if len(node) > 1 else []
    else:
        return ""

    tid = gid()
    ts = str(int(time.time() * 1000))

    parts = [f'<topic id="{tid}" timestamp="{ts}">']
    parts.append(f'<title>{esc(title)}</title>')

    if children:
        parts.append('<children><topics type="attached">')
        for child in children:
            parts.append(build_topic(child))
        parts.append('</topics></children>')

    parts.append('</topic>')
    return ''.join(parts)

# ============================================================
# Mind map data structure: (title, [children])
# ============================================================
mindmap = (
    "hostapd-2.11\n函数调用流程", [

    ("1. 程序启动流程", [
        ("main()", [
            ("hostapd_init()", [
                ("hostapd_interface_init()", [
                    ("hostapd_interface_init2()", [
                        ("hostapd_setup_interface()", [
                            ("hostapd_select_hw_mode()"),
                            ("hostapd_check_ht_capab()"),
                            ("hostapd_setup_interface_complete()", [
                                ("hostapd_setup_bss()", [
                                    ("hostapd_setup_encryption()"),
                                    ("ieee802_1x_init()"),
                                    ("wpa_init()"),
                                    ("ieee802_11_set_beacon()", [
                                        ("ieee802_11_build_ap_params()"),
                                        ("hostapd_set_ap_params() [驱动]"),
                                    ]),
                                    ("accounting_init()"),
                                    ("hostapd_set_wps_encryption_types()"),
                                ]),
                            ]),
                        ]),
                    ]),
                ]),
            ]),
            ("eloop_register_signal_terminate()"),
            ("eloop_run() ← 进入主事件循环"),
        ]),
    ]),

    ("2. 802.11 管理帧处理", [
        ("ieee802_11_mgmt() [帧入口]", [
            ("handle_auth() [认证帧]", [
                ("handle_auth_sae() [WPA3-SAE]", [
                    ("sae_parse_commit()"),
                    ("sae_process_commit()"),
                    ("sae_accept_sta()"),
                ]),
                ("handle_auth_fils() [FILS认证]", [
                    ("fils_hlp_finish_assoc()"),
                ]),
                ("auth_sae_init_committed()"),
            ]),
            ("handle_assoc() [关联帧]", [
                ("hostapd_get_aid()"),
                ("copy_sta_ht_capab() [802.11n]"),
                ("copy_sta_vht_capab() [802.11ac]"),
                ("copy_sta_he_capab() [802.11ax]"),
                ("copy_sta_eht_capab() [802.11be]"),
                ("wpa_auth_sta_associated() → 触发WPA握手"),
                ("ieee802_1x_new_station() → 触发802.1X"),
                ("hostapd_sta_assoc() [驱动]"),
            ]),
            ("handle_deauth() [去认证]", [
                ("ap_sta_deauthenticate()"),
                ("wpa_auth_sta_deinit()"),
                ("ieee802_1x_free_station()"),
                ("accounting_sta_stop()"),
            ]),
            ("handle_disassoc() [去关联]", [
                ("ap_sta_disassociate()"),
            ]),
            ("ieee802_11_sa_query_action() [SA Query]"),
        ]),
    ]),

    ("3. WPA/WPA2 四次握手", [
        ("wpa_auth_sta_associated() [触发]", [
            ("wpa_sm_step() [状态机驱动]", [
                ("① SEND Msg1/4", [
                    ("wpa_send_eapol()"),
                    ("  → 生成 ANonce"),
                    ("  → __wpa_send_eapol()"),
                    ("  → 发送 EAPOL-Key(ANonce)"),
                ]),
                ("② RECV Msg2/4", [
                    ("wpa_receive()"),
                    ("  → wpa_verify_key_mic()"),
                    ("  → wpa_derive_ptk() 派生PTK"),
                    ("  → 验证 SNonce + MIC"),
                ]),
                ("③ SEND Msg3/4", [
                    ("__wpa_send_eapol()"),
                    ("  → 安装 GTK"),
                    ("  → 发送 EAPOL-Key(ANonce,GTK,MIC)"),
                ]),
                ("④ RECV Msg4/4", [
                    ("wpa_receive()"),
                    ("  → wpa_verify_key_mic()"),
                    ("  → wpa_auth_set_port()=AUTHORIZED"),
                    ("  → ieee802_1x_notify_port_enabled()"),
                ]),
            ]),
        ]),
        ("802.11r FT 快速漫游", [
            ("wpa_ft_process_auth_req()", [
                ("wpa_ft_derive_pmk_r1()"),
                ("wpa_ft_encrypt_r1kh()"),
            ]),
            ("wpa_ft_process_reassoc_req()", [
                ("wpa_ft_parse_ies()"),
                ("wpa_ft_install_ptk()"),
            ]),
        ]),
        ("WPA3-SAE 握手", [
            ("sae_process_commit()"),
            ("sae_derive_ptk()"),
            ("→ 转入四次握手流程"),
        ]),
    ]),

    ("4. IEEE 802.1X 认证", [
        ("ieee802_1x_new_station() [新站点]", [
            ("eapol_auth_alloc()", [
                ("eap_server_sm_init()", [
                    ("eap_server_sm_step() [EAP状态机]"),
                ]),
            ]),
        ]),
        ("ieee802_1x_receive() [接收EAPOL]", [
            ("eapol_auth_step()", [
                ("eap_server_sm_step()", [
                    ("EAP方法分发:", [
                        ("eap_server_identity_process()"),
                        ("eap_server_tls_process()"),
                        ("eap_server_peap_process()"),
                        ("eap_server_ttls_process()"),
                        ("eap_server_mschapv2_process()"),
                        ("eap_server_pwd_process()"),
                        ("eap_server_sim_process()"),
                        ("eap_server_aka_process()"),
                        ("eap_server_fast_process()"),
                        ("eap_server_teap_process()"),
                    ]),
                ]),
                ("RADIUS转发:", [
                    ("ieee802_1x_encapsulate_radius()"),
                    ("  → radius_client_send()"),
                ]),
            ]),
        ]),
        ("认证完成回调:", [
            ("ieee802_1x_set_sta_authorized()"),
            ("ieee802_1x_notify_port_enabled()"),
            ("accounting_sta_start()"),
        ]),
    ]),

    ("5. RADIUS 交互流程", [
        ("认证请求 (Access-Request)", [
            ("ieee802_1x_encapsulate_radius()", [
                ("radius_msg_new(RADIUS_AUTH)"),
                ("radius_msg_add_attr() 添加属性"),
                ("add_common_radius_attr()"),
                ("radius_msg_finish_srv() 签名"),
                ("radius_client_send() 发送"),
            ]),
        ]),
        ("认证响应 (Access-Accept/Reject)", [
            ("radius_client_receive()", [
                ("radius_msg_parse() 解析"),
                ("radius_msg_verify() 验证"),
                ("回调 → ieee802_1x_receive_auth()"),
                ("  → 解析RADIUS属性"),
                ("  → ieee802_1x_set_sta_authorized()"),
            ]),
        ]),
        ("计费交互", [
            ("accounting_sta_start()", [
                ("radius_msg_new(RADIUS_ACCT)"),
                ("radius_client_send() → Acct-Start"),
            ]),
            ("accounting_sta_interim()", [
                ("→ Acct-Interim-Update"),
            ]),
            ("accounting_sta_stop()", [
                ("→ Acct-Stop"),
            ]),
        ]),
        ("内置RADIUS服务器", [
            ("radius_server_init()"),
            ("radius_server_process()"),
        ]),
    ]),

    ("6. Beacon/Probe 处理", [
        ("ieee802_11_set_beacon() [设置Beacon]", [
            ("ieee802_11_build_ap_params()", [
                ("hostapd_eid_supp_rates()"),
                ("hostapd_eid_ht_capabilities() [HT]"),
                ("hostapd_eid_vht_capabilities() [VHT]"),
                ("hostapd_eid_he_capab() [HE]"),
                ("hostapd_eid_eht_capab() [EHT]"),
                ("hostapd_eid_rsnxe() [RSN扩展]"),
                ("hostapd_eid_rnr() [邻居报告]"),
                ("hostapd_eid_mbssid() [多BSSID]"),
                ("hostapd_eid_interworking() [Hotspot]"),
                ("hostapd_eid_mbo() [MBO]"),
                ("hostapd_eid_fils_indic() [FILS]"),
                ("hostapd_eid_owe_trans() [OWE]"),
                ("hostapd_eid_dpp_cc() [DPP]"),
            ]),
            ("hostapd_set_ap_params() [下发驱动]"),
        ]),
        ("handle_probe_req() [探测请求]", [
            ("ieee802_11_build_ap_params()"),
            ("hostapd_probe_resp_tx()"),
            ("sta_track_add() [站点跟踪]"),
        ]),
        ("ieee802_11_update_beacons() [更新Beacon]"),
    ]),

    ("7. DFS 信道管理", [
        ("hostapd_handle_dfs() [DFS入口]", [
            ("hostapd_dfs_start_cac()", [
                ("→ CAC监听期开始 (60s)"),
            ]),
            ("hostapd_dfs_complete_cac()", [
                ("→ 信道可用, 启动AP"),
            ]),
            ("hostapd_dfs_radar_detected()", [
                ("→ 停止Beacon"),
                ("hostapd_switch_channel()"),
                ("→ 切换到新信道"),
                ("→ 重新启动CAC"),
            ]),
            ("hostapd_dfs_nop_finished()", [
                ("→ 非占用期结束"),
                ("→ 信道可重新使用"),
            ]),
        ]),
        ("ACS 自动信道选择", [
            ("acs_init()"),
            ("acs_scan_complete()"),
            ("acs_pick_channel()"),
        ]),
    ]),

    ("8. 事件循环机制 (eloop)", [
        ("eloop_init() [初始化]"),
        ("eloop_run() [主循环]", [
            ("select() / epoll_wait() [阻塞等待]"),
            ("Socket读事件", [
                ("drv_callbacks → ieee802_11_mgmt()"),
                ("radius_client_receive()"),
                ("ctrl_iface_receive()"),
                ("l2_packet_receive()"),
            ]),
            ("超时事件", [
                ("ap_sta_timer() [STA超时]"),
                ("wpa_auth_sm_step() [WPA重传]"),
                ("accounting_sta_interim() [计费更新]"),
                ("sae_timer() [SAE重传]"),
                ("dfs_cac_timeout() [CAC超时]"),
            ]),
            ("信号事件", [
                ("SIGTERM → eloop_terminate()"),
                ("SIGHUP → hostapd_reload()"),
                ("SIGUSR1 → hostapd_dump_state()"),
            ]),
        ]),
        ("eloop_terminate() [退出循环]"),
        ("eloop_destroy() [释放资源]"),
    ]),

    ("9. WPS 配置流程", [
        ("wps_hostapd_init() [初始化]", [
            ("wps_registrar_init()"),
        ]),
        ("WPS PBC 按钮流程", [
            ("hostapd_wps_button_pushed()"),
            ("wps_registrar_button_pushed()"),
            ("→ 等待Enrollee连接"),
        ]),
        ("WPS PIN 流程", [
            ("hostapd_wps_add_pin()"),
            ("wps_registrar_add_pin()"),
        ]),
        ("EAP-WSC 交互", [
            ("eap_server_wsc_process()"),
            ("wps_process_msg()"),
            ("wps_build_msg()"),
            ("wps_registrar_process_msg()"),
        ]),
        ("WPS 完成", [
            ("wps_registrar_success()"),
            ("→ 派发网络凭据"),
            ("→ 配置STA"),
        ]),
    ]),

    ("10. 驱动回调流程", [
        ("drv_callbacks.c [驱动→hostapd]", [
            ("hostapd_handle_event()", [
                ("EVENT_RX_MGMT → ieee802_11_mgmt()"),
                ("EVENT_TX_STATUS → hostapd_tx_status()"),
                ("EVENT_ASSOC → hostapd_notif_assoc()"),
                ("EVENT_DISASSOC → hostapd_notif_disassoc()"),
                ("EVENT_EAPOL_RX → ieee802_1x_receive()"),
                ("EVENT_NEW_STA → hostapd_handle_new_sta()"),
            ]),
            ("DFS事件:", [
                ("EVENT_DFS_RADAR_DETECTED → hostapd_dfs_radar_detected()"),
                ("EVENT_DFS_CAC_FINISHED → hostapd_dfs_complete_cac()"),
                ("EVENT_DFS_NOP_FINISHED → hostapd_dfs_nop_finished()"),
            ]),
        ]),
    ]),

])

# ============================================================
# Generate XMind file
# ============================================================

ts = str(int(time.time() * 1000))
sheet_id = gid()
root_id = gid()

content = f'''<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<xmap-content xmlns="urn:xmind:xmap:xmlns:content:2.0" xmlns:fo="http://www.w3.org/1999/XSL/Format" xmlns:svg="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:xlink="http://www.w3.org/1999/xlink" timestamp="{ts}" version="2.0">
<sheet id="{sheet_id}" timestamp="{ts}">
<topic id="{root_id}" timestamp="{ts}" structure-class="org.xmind.ui.map.unbalanced">
<title>{esc(mindmap[0])}</title>
<children>
<topics type="attached">
'''

for branch in mindmap[1]:
    content += build_topic(branch)

content += '''
</topics>
</children>
<position svg:x="0" svg:y="0"/>
</topic>
<title>hostapd函数调用流程</title>
</sheet>
</xmap-content>'''

meta = f'''<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<meta xmlns="urn:xmind:xmap:xmlns:meta:2.0" version="2.0">
<Author>hostapd-analyzer</Author>
<Createtime>{ts}</Createtime>
<Creator>xmind</Creator>
<Version>3.7.0</Version>
</meta>'''

manifest = '''<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<manifest xmlns="urn:xmind:xmap:xmlns:manifest:1.0">
<file-entry path="content.xml"/>
<file-entry path="meta.xml"/>
</manifest>'''

output_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hostapd_call_flow.xmind")

with zipfile.ZipFile(output_path, 'w', zipfile.ZIP_DEFLATED) as zf:
    zf.writestr('content.xml', content)
    zf.writestr('meta.xml', meta)
    zf.writestr('manifest.xml', manifest)

print(f"XMind file generated: {output_path}")
print(f"Total topics: {_id_counter}")
