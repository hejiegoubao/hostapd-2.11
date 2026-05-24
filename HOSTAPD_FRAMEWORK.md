# hostapd-2.11 源码框架思维导图

## 1. 项目总览

hostapd 是 IEEE 802.11 AP（接入点）和 IEEE 802.1X/WPA/WPA2/WPA3/EAP 认证器的开源实现。
由 Jouni Malinen 开发，支持完整的 Wi-Fi AP 协议栈。

---

## 2. 顶层目录结构

```
hostapd-2.11/
├── hostapd/          # 主程序入口 + 控制接口 + 配置
└── src/              # 核心库源码
    ├── ap/           # AP 核心逻辑（最大模块）
    ├── common/       # 公共定义与工具
    ├── crypto/       # 密码学抽象层
    ├── drivers/      # 驱动抽象层
    ├── eap_common/   # EAP 公共定义
    ├── eap_server/   # EAP 服务器实现
    ├── eapol_auth/   # EAPOL 认证器状态机
    ├── fst/          # Fast Session Transfer
    ├── l2_packet/    # 二层数据包收发
    ├── p2p/          # Wi-Fi Direct (P2P)
    ├── pae/          # MACsec (IEEE 802.1X CAK)
    ├── pasn/         # PASN 认证
    ├── radius/       # RADIUS 协议
    ├── rsn_supp/     # RSNA Supplicant（WPA客户端）
    ├── tls/          # 自包含 TLS 实现
    ├── utils/        # 通用工具库
    └── wps/          # Wi-Fi Protected Setup
```

---

## 3. 思维导图（文本格式）

```
hostapd-2.11
│
├── 主程序入口 (hostapd/)
│   ├── main.c — 程序入口，初始化与事件循环
│   ├── config_file.c/h — 配置文件解析
│   ├── ctrl_iface.c/h — 控制接口（UNIX socket/UDP）
│   ├── hostapd_cli.c — 命令行控制客户端
│   └── eap_register.c/h — EAP 方法注册
│
├── AP 核心逻辑 (src/ap/) ★★★ 最核心模块
│   │
│   ├── 核心数据结构
│   │   ├── hostapd_data — 单个 BSS 实例数据
│   │   ├── hostapd_iface — 单个接口（多 BSS）
│   │   ├── hostapd_config — 全局配置
│   │   ├── hostapd_bss_config — BSS 级配置
│   │   ├── sta_info — 站点信息表
│   │   └── hapd_interfaces — 多接口管理
│   │
│   ├── 802.11 管理帧处理
│   │   ├── ieee802_11.c/h — 认证/关联/去关联管理
│   │   │   ├── ieee802_11_mgmt() — 管理帧入口
│   │   │   ├── handle_auth() — 认证处理
│   │   │   ├── handle_assoc() — 关联处理
│   │   │   ├── handle_deauth() — 去认证处理
│   │   │   ├── handle_disassoc() — 去关联处理
│   │   │   └── SAE/OWE/FILS 认证处理
│   │   ├── ieee802_11_ht.c — HT (802.11n) 能力
│   │   ├── ieee802_11_vht.c — VHT (802.11ac) 能力
│   │   ├── ieee802_11_he.c — HE (802.11ax/Wi-Fi 6) 能力
│   │   ├── ieee802_11_eht.c — EHT (802.11be/Wi-Fi 7) 能力
│   │   ├── ieee802_11_shared.c — 共享 802.11 功能
│   │   ├── ieee802_11_auth.c/h — 认证管理
│   │   └── beacon.c/h — Beacon/Probe Response
│   │       ├── ieee802_11_set_beacon() — 设置 Beacon
│   │       ├── handle_probe_req() — 处理探测请求
│   │       └── ieee802_11_build_ap_params() — 构建 AP 参数
│   │
│   ├── WPA/WPA2/WPA3 认证
│   │   ├── wpa_auth.c/h — WPA 认证器核心 ★★★
│   │   │   ├── wpa_init() — 初始化 WPA 认证器
│   │   │   ├── wpa_receive() — 接收 EAPOL 帧
│   │   │   ├── wpa_sm_step() — 状态机步进
│   │   │   ├── wpa_auth_sta_associated() — STA 关联通知
│   │   │   └── __wpa_send_eapol() — 发送 EAPOL 帧
│   │   ├── wpa_auth_ft.c — Fast BSS Transition (802.11r)
│   │   ├── wpa_auth_glue.c/h — WPA 与 hostapd 的粘合层
│   │   ├── wpa_auth_ie.c/h — WPA IE 解析与构建
│   │   └── wpa_auth_kay.c/h — MACsec 密钥协商
│   │
│   ├── IEEE 802.1X 认证
│   │   ├── ieee802_1x.c/h — 802.1X 认证器
│   │   │   ├── ieee802_1x_receive() — 接收 EAPOL
│   │   │   ├── ieee802_1x_new_station() — 新站点认证
│   │   │   ├── ieee802_1x_init/deinit() — 初始化/清理
│   │   │   └── ieee802_1x_encapsulate_radius() — 封装 RADIUS
│   │   └── authsrv.c/h — 认证服务器集成
│   │
│   ├── AP 生命周期
│   │   ├── hostapd.c — AP 初始化/启动/停止 ★
│   │   │   ├── hostapd_setup_interface() — 设置接口
│   │   │   ├── hostapd_setup_bss() — 设置 BSS
│   │   │   └── hostapd_cleanup() — 清理
│   │   ├── ap_config.c/h — 配置管理
│   │   ├── ap_drv_ops.c/h — 驱动操作封装
│   │   ├── drv_callbacks.c — 驱动事件回调
│   │   └── hw_features.c/h — 硬件特性检测
│   │
│   ├── 站点管理
│   │   ├── sta_info.c/h — 站点信息管理
│   │   │   ├── ap_sta_add() — 添加站点
│   │   │   ├── ap_sta_free() — 释放站点
│   │   │   └── ap_sta_session_timeout() — 会话超时
│   │   └── ap_list.c/h — AP 列表管理
│   │
│   ├── RADIUS 计费
│   │   └── accounting.c/h — RADIUS 计费
│   │       ├── accounting_sta_start() — 开始计费
│   │       └── accounting_sta_stop() — 停止计费
│   │
│   ├── DFS (动态频率选择)
│   │   └── dfs.c/h — DFS 雷达检测与信道切换
│   │       ├── hostapd_handle_dfs() — 处理 DFS
│   │       ├── hostapd_dfs_radar_detected() — 雷达检测
│   │       └── hostapd_dfs_complete_cac() — CAC 完成
│   │
│   ├── 其他 AP 功能
│   │   ├── vlan.c/h — VLAN 管理
│   │   ├── wmm.c/h — WMM QoS
│   │   ├── wnm_ap.c/h — Wireless Network Management
│   │   ├── rrm.c/h — Radio Resource Measurement
│   │   ├── pmksa_cache_auth.c/h — PMKSA 缓存
│   │   ├── preauth_auth.c/h — 预认证
│   │   ├── tkip_countermeasures.c/h — TKIP 对策
│   │   ├── bss_load.c/h — BSS 负载
│   │   ├── acs.c/h — 自动信道选择
│   │   ├── airtime_policy.c/h — 空中时间策略
│   │   ├── gas_serv.c/h — GAS/ANQP 服务
│   │   ├── hs20.c/h — Hotspot 2.0
│   │   ├── mbo_ap.c/h — MBO (Multiband Operation)
│   │   ├── dpp_hostapd.c/h — DPP (Device Provisioning Protocol)
│   │   ├── p2p_hostapd.c/h — P2P 集成
│   │   ├── wps_hostapd.c/h — WPS 集成
│   │   ├── fils_hlp.c/h — FILS HLP
│   │   ├── ndisc_snoop.c/h — ND 侦听
│   │   ├── dhcp_snoop.c/h — DHCP 侦听
│   │   ├── x_snoop.c/h — 通用侦听框架
│   │   ├── neighbor_db.c/h — 邻居数据库
│   │   ├── comeback_token.c/h — Comeback Token
│   │   ├── taxonomy.c/h — STA 分类学
│   │   ├── nan_usd_ap.c/h — NAN/USD 服务
│   │   └── eth_p_oui.c/h — OUI 扩展 EtherType
│   │
│   └── 控制接口
│       └── ctrl_iface_ap.c/h — AP 控制接口命令
│
├── 驱动抽象层 (src/drivers/) ★★
│   ├── driver.h — 驱动接口定义 ★★★
│   │   ├── struct wpa_driver_ops — 驱动操作函数表
│   │   │   ├── init/deinit — 初始化/反初始化
│   │   │   ├── set_ap — 设置 AP 参数
│   │   │   ├── hapd_send_mgmt_frame — 发送管理帧
│   │   │   ├── get_hw_feature_data — 获取硬件特性
│   │   │   ├── set_freq — 设置频率
│   │   │   └── sta_add/sta_remove — 添加/移除站点
│   │   └── 事件类型 (EVENT_ASSOC/EVENT_DISASSOC/...)
│   │
│   ├── driver_nl80211.c — Linux nl80211 驱动 ★ (最常用)
│   ├── driver_hostap.c — Host AP 驱动 (旧版)
│   ├── driver_wired.c — 有线驱动
│   ├── driver_bsd.c — BSD 驱动
│   ├── driver_none.c — 空驱动（测试用）
│   └── driver_macsec_*.c — MACsec 驱动
│
├── RADIUS 协议 (src/radius/)
│   ├── radius.c/h — RADIUS 消息编解码
│   │   ├── radius_msg_new() — 创建 RADIUS 消息
│   │   ├── radius_msg_add_attr() — 添加属性
│   │   ├── radius_msg_finish_srv() — 完成消息
│   │   └── radius_msg_parse() — 解析消息
│   ├── radius_client.c/h — RADIUS 客户端
│   │   ├── radius_client_init() — 初始化客户端
│   │   ├── radius_client_send() — 发送消息
│   │   └── radius_client_register() — 注册处理器
│   ├── radius_server.c/h — RADIUS 服务器
│   │   ├── radius_server_init() — 初始化服务器
│   │   └── radius_server_deinit() — 清理服务器
│   └── radius_das.c/h — RADIUS DAS (断开授权服务器)
│
├── EAP 服务器 (src/eap_server/)
│   ├── eap.h — EAP 服务器核心接口
│   │   ├── eap_server_sm_init() — 初始化 EAP 状态机
│   │   ├── eap_server_sm_step() — 状态机步进
│   │   └── eap_server_sm_deinit() — 销毁状态机
│   ├── eap_server.c — EAP 全认证器状态机 (RFC 4137)
│   ├── eap_server_identity.c — EAP-Identity
│   ├── eap_server_md5.c — EAP-MD5
│   ├── eap_server_tls.c — EAP-TLS
│   ├── eap_server_ttls.c — EAP-TTLS
│   ├── eap_server_peap.c — EAP-PEAP
│   ├── eap_server_fast.c — EAP-FAST
│   ├── eap_server_teap.c — EAP-TEAP
│   ├── eap_server_mschapv2.c — EAP-MSCHAPv2
│   ├── eap_server_gtc.c — EAP-GTC
│   ├── eap_server_pwd.c — EAP-PWD
│   ├── eap_server_sim.c — EAP-SIM
│   ├── eap_server_aka.c — EAP-AKA/AKA'
│   ├── eap_server_psk.c — EAP-PSK
│   ├── eap_server_sake.c — EAP-SAKE
│   ├── eap_server_eke.c — EAP-EKE
│   ├── eap_server_ikev2.c — EAP-IKEv2
│   ├── eap_server_pax.c — EAP-PAX
│   ├── eap_server_gpsk.c — EAP-GPSK
│   ├── eap_server_tnc.c — EAP-TNC
│   ├── eap_server_wsc.c — EAP-WSC (WPS)
│   ├── eap_sim_db.c/h — EAP-SIM/AKA 数据库
│   └── ikev2.c/h — IKEv2 协议实现
│
├── EAP 公共定义 (src/eap_common/)
│   ├── eap_common.c/h — EAP 公共函数
│   ├── eap_defs.h — EAP 类型/代码定义
│   └── eap_*_common.c/h — 各 EAP 方法的公共定义
│
├── EAPOL 认证器 (src/eapol_auth/)
│   ├── eapol_auth_sm.c/h — EAPOL 认证器状态机
│   │   ├── eapol_auth_alloc() — 分配状态机
│   │   ├── eapol_auth_free() — 释放状态机
│   │   ├── eapol_auth_step() — 状态机步进
│   │   └── eapol_auth_eap_pending_cb() — EAP 回调
│   └── eapol_auth_dump.c — 状态机调试输出
│
├── WPS (src/wps/)
│   ├── wps.c/h — WPS 核心协议
│   │   ├── wps_init() — 初始化 WPS 上下文
│   │   ├── wps_process_msg() — 处理 WPS 消息
│   │   └── wps_get_msg() — 获取 WPS 消息
│   ├── wps_registrar.c — WPS 注册器 (AP 端)
│   ├── wps_enrollee.c — WPS 注册设备
│   ├── wps_er.c — WPS External Registrar
│   ├── wps_attr_build.c — 属性构建
│   ├── wps_attr_parse.c — 属性解析
│   ├── wps_attr_process.c — 属性处理
│   ├── wps_common.c — WPS 公共函数
│   ├── wps_dev_attr.c — 设备属性
│   ├── wps_validate.c — 消息验证
│   ├── wps_upnp.c — WPS UPnP 支持
│   └── http_server/client.c — HTTP 服务
│
├── 密码学抽象层 (src/crypto/) ★★
│   ├── crypto.h — 统一密码学 API ★★★
│   │   ├── 哈希: md5_vector/sha1_vector/sha256_vector/sha384_vector/sha512_vector
│   │   ├── AES: aes_encrypt_init/aes_encrypt/aes_decrypt_init/aes_decrypt
│   │   ├── HMAC: crypto_hash_init/crypto_hash_update/crypto_hash_finish
│   │   ├── RSA: crypto_public_key_import/crypto_private_key_import
│   │   ├── DH: crypto_dh_init/crypto_dh_derive_secret
│   │   ├── EC: crypto_ec_init/crypto_ec_point_mul/crypto_ecdh_init
│   │   ├── EC 密钥: crypto_ec_key_gen/crypto_ec_key_sign/crypto_ec_key_verify
│   │   ├── HPKE: hpke_base_seal/hpke_base_open
│   │   └── CSR: crypto_csr_init/crypto_csr_sign
│   │
│   ├── 后端适配 (编译时选一)
│   │   ├── crypto_openssl.c — OpenSSL 后端
│   │   ├── crypto_wolfssl.c — wolfSSL 后端
│   │   ├── crypto_gnutls.c — GnuTLS 后端
│   │   ├── crypto_internal.c — 内部实现
│   │   └── crypto_none.c — 空实现
│   │
│   ├── TLS 抽象 (tls.h)
│   │   ├── tls_init/tls_deinit — TLS 上下文
│   │   ├── tls_connection_handshake — TLS 握手
│   │   └── tls_connection_encrypt/decrypt — TLS 加解密
│   │
│   └── TLS 后端
│       ├── tls_openssl.c — OpenSSL TLS
│       ├── tls_wolfssl.c — wolfSSL TLS
│       ├── tls_gnutls.c — GnuTLS TLS
│       └── tls_internal.c — 内部 TLS (桥接 src/tls/)
│
├── 自包含 TLS 实现 (src/tls/)
│   ├── tlsv1_client.h — TLSv1 客户端
│   │   ├── tlsv1_client_init/deinit — 创建/销毁
│   │   ├── tlsv1_client_handshake — 执行握手
│   │   └── tlsv1_client_encrypt/decrypt — 加解密
│   ├── tlsv1_server.h — TLSv1 服务端
│   │   ├── tlsv1_server_init/deinit — 创建/销毁
│   │   ├── tlsv1_server_handshake — 执行握手
│   │   └── tlsv1_server_encrypt/decrypt — 加解密
│   ├── tlsv1_common.c/h — TLS 公共函数
│   ├── tlsv1_record.c/h — TLS 记录层
│   ├── tlsv1_cred.c/h — 凭证管理
│   ├── x509v3.c/h — X.509v3 证书解析与验证
│   ├── asn1.c/h — ASN.1 DER 解析
│   ├── pkcs1.c/h — PKCS#1 RSA
│   ├── pkcs5.c/h — PKCS#5 密码基加密
│   ├── pkcs8.c/h — PKCS#8 私钥
│   ├── rsa.c/h — RSA 算法
│   └── bignum.c/h — 大整数运算
│
├── 公共定义 (src/common/)
│   ├── ieee802_11_defs.h — 802.11 协议常量 ★★★
│   ├── ieee802_11_common.c/h — 802.11 公共函数
│   ├── ieee802_1x_defs.h — 802.1X 定义
│   ├── wpa_common.c/h — WPA 公共函数
│   │   ├── wpa_parse_wpa_ie() — 解析 WPA IE
│   │   ├── wpa_insert_pmkid() — 插入 PMKID
│   │   └── wpa_eapol_key_mic() — 计算 EAPOL Key MIC
│   ├── eapol_common.h — EAPOL 公共定义
│   ├── gas.c/h — GAS/ANQP 协议
│   ├── dpp.c/h — DPP 协议
│   ├── sae.c/h — SAE (WPA3) 认证
│   ├── dragonfly.c/h — Dragonfly 密钥交换
│   ├── ocv.c/h — Operating Channel Validation
│   ├── ptksa_cache.c/h — PTKSA 缓存
│   ├── wpa_ctrl.c/h — 控制接口库
│   ├── cli.c/h — 命令行接口
│   ├── ctrl_iface_common.c/h — 控制接口公共
│   ├── defs.h — 基本类型定义
│   ├── version.h — 版本信息
│   └── hw_features_common.c/h — 硬件特性公共
│
├── 通用工具库 (src/utils/)
│   ├── eloop.c/h — 事件循环 ★★★
│   │   ├── eloop_init() — 初始化事件循环
│   │   ├── eloop_run() — 运行事件循环
│   │   ├── eloop_terminate() — 终止事件循环
│   │   ├── eloop_register_read_sock() — 注册读 socket
│   │   ├── eloop_register_timeout() — 注册超时
│   │   ├── eloop_register_signal() — 注册信号
│   │   └── eloop_register_event() — 注册通用事件
│   ├── os.h — 操作系统抽象
│   │   ├── os_unix.c — Unix 实现
│   │   ├── os_win32.c — Windows 实现
│   │   └── os_none.c — 空实现
│   ├── wpabuf.c/h — 数据缓冲区管理 ★
│   ├── common.c/h — 通用辅助函数
│   ├── base64.c/h — Base64 编解码
│   ├── json.c/h — JSON 解析
│   ├── uuid.c/h — UUID 生成
│   ├── ip_addr.c/h — IP 地址处理
│   ├── crc32.c/h — CRC32 校验
│   ├── list.h — 双向链表
│   ├── bitfield.c/h — 位域操作
│   ├── config.c/h — 配置文件解析
│   ├── ext_password.c/h — 外部密码后端
│   ├── wpa_debug.c/h — 调试输出
│   ├── edit.c/h — 命令行编辑
│   ├── state_machine.h — 状态机宏
│   ├── trace.c/h — 跟踪支持
│   ├── radiotap.c/h — Radiotap 解析
│   ├── pcsc_funcs.c/h — PC/SC 智能卡
│   ├── browser.c/h — 浏览器集成
│   ├── http_curl.c — HTTP (cURL)
│   └── xml_libxml2.c — XML 解析
│
├── 二层数据包 (src/l2_packet/)
│   └── l2_packet.h — 二层包接口
│       ├── l2_packet_init() — 初始化二层接口
│       ├── l2_packet_deinit() — 反初始化
│       ├── l2_packet_send() — 发送数据包
│       └── l2_packet_get_own_addr() — 获取本机 MAC
│   ├── l2_packet_linux.c — Linux 实现
│   ├── l2_packet_pcap.c — libpcap 实现
│   ├── l2_packet_winpcap.c — WinPcap 实现
│   └── l2_packet_freebsd.c — FreeBSD 实现
│
├── P2P / Wi-Fi Direct (src/p2p/)
│   ├── p2p.c/h — P2P 核心协议
│   │   ├── p2p_init() — 初始化 P2P
│   │   ├── p2p_deinit() — 清理 P2P
│   │   └── p2p_scan_res_handler() — 扫描结果处理
│   ├── p2p_go_neg.c — GO 协商
│   ├── p2p_group.c — P2P 组管理
│   ├── p2p_invitation.c — P2P 邀请
│   ├── p2p_dev_disc.c — 设备发现
│   ├── p2p_sd.c — 服务发现
│   ├── p2p_pd.c — Provision Discovery
│   ├── p2p_build.c — 消息构建
│   ├── p2p_parse.c — 消息解析
│   └── p2p_utils.c — 工具函数
│
├── FST (src/fst/)
│   ├── fst.c/h — Fast Session Transfer 核心
│   ├── fst_group.c/h — FST 组管理
│   ├── fst_session.c/h — FST 会话管理
│   ├── fst_iface.c/h — FST 接口管理
│   └── fst_ctrl_iface.c/h — FST 控制接口
│
├── MACsec / PAE (src/pae/)
│   ├── ieee802_1x_kay.c/h — Key Agreeement Entity (KaY)
│   ├── ieee802_1x_cp.c/h — Controlled Port 状态机
│   ├── ieee802_1x_key.c/h — MACsec 密钥生成
│   └── ieee802_1x_secy_ops.c/h — SecY 操作接口
│
├── PASN (src/pasn/)
│   ├── pasn_common.c/h — PASN 公共函数
│   ├── pasn_initiator.c — PASN 发起方
│   └── pasn_responder.c — PASN 响应方
│
└── RSNA Supplicant (src/rsn_supp/) — WPA 客户端侧
    ├── wpa.c/h — WPA Supplicant 核心
    ├── wpa_ft.c — FT 支持
    ├── wpa_ie.c/h — WPA IE 处理
    ├── pmksa_cache.c/h — PMKSA 缓存
    ├── preauth.c/h — 预认证
    └── tdls.c — TDLS 支持
```

---

## 4. 核心数据流

```
STA (无线客户端)
    │
    │ 802.11 管理帧 (Auth/Assoc/Deauth/...)
    ▼
┌─────────────────────────────────────────────────┐
│  驱动层 (src/drivers/)                          │
│  driver_nl80211.c ←→ Linux nl80211 接口         │
└──────────────┬──────────────────────────────────┘
               │ 回调事件 (drv_callbacks.c)
               ▼
┌─────────────────────────────────────────────────┐
│  AP 核心层 (src/ap/)                            │
│                                                  │
│  ieee802_11.c ─── 管理帧分发                     │
│       │                                          │
│       ├──→ beacon.c ─── Beacon/Probe Response    │
│       │                                          │
│       ├──→ sta_info.c ─── 站点管理               │
│       │                                          │
│       ├──→ wpa_auth.c ─── WPA/WPA2/WPA3 认证    │
│       │       │                                  │
│       │       ├──→ wpa_auth_ft.c (802.11r FT)   │
│       │       └──→ wpa_auth_ie.c (IE 处理)      │
│       │                                          │
│       ├──→ ieee802_1x.c ─── 802.1X 认证         │
│       │       │                                  │
│       │       ├──→ eapol_auth_sm.c (EAPOL 状态机)│
│       │       │       │                          │
│       │       │       └──→ eap_server/ (EAP 方法)│
│       │       │                                  │
│       │       └──→ radius_client.c (RADIUS 认证) │
│       │                                          │
│       ├──→ accounting.c ─── RADIUS 计费          │
│       │                                          │
│       └──→ dfs.c ─── DFS 信道管理               │
│                                                  │
└─────────────────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────┐
│  基础设施层                                      │
│                                                  │
│  eloop.c ─── 事件循环 (select/epoll)             │
│  l2_packet/ ─── 二层包收发                       │
│  crypto/ ─── 密码学操作                          │
│  tls/ ─── TLS 加密通道                           │
│  utils/ ─── 通用工具                             │
│                                                  │
└─────────────────────────────────────────────────┘
```

---

## 5. 关键 API 接口速查表

### 5.1 AP 生命周期

| API | 文件 | 作用 |
|-----|------|------|
| `hostapd_setup_interface()` | ap/hostapd.c | 设置并启动 AP 接口 |
| `hostapd_setup_bss()` | ap/hostapd.c | 设置单个 BSS |
| `hostapd_cleanup()` | ap/hostapd.c | 清理 AP 资源 |
| `hostapd_interface_init()` | ap/hostapd.c | 初始化接口 |

### 5.2 802.11 管理帧

| API | 文件 | 作用 |
|-----|------|------|
| `ieee802_11_mgmt()` | ap/ieee802_11.c | 管理帧处理入口 |
| `ieee802_11_set_beacon()` | ap/beacon.c | 设置 Beacon 帧 |
| `handle_probe_req()` | ap/beacon.c | 处理 Probe Request |
| `ieee802_11_build_ap_params()` | ap/beacon.c | 构建 AP 参数 |

### 5.3 WPA 认证

| API | 文件 | 作用 |
|-----|------|------|
| `wpa_init()` | ap/wpa_auth.c | 初始化 WPA 认证器 |
| `wpa_receive()` | ap/wpa_auth.c | 接收 EAPOL-Key 帧 |
| `wpa_auth_sm_step()` | ap/wpa_auth.c | WPA 状态机步进 |
| `wpa_auth_sta_associated()` | ap/wpa_auth.c | 通知 STA 关联 |
| `__wpa_send_eapol()` | ap/wpa_auth.c | 发送 EAPOL-Key 帧 |

### 5.4 IEEE 802.1X

| API | 文件 | 作用 |
|-----|------|------|
| `ieee802_1x_init()` | ap/ieee802_1x.c | 初始化 802.1X |
| `ieee802_1x_receive()` | ap/ieee802_1x.c | 接收 EAPOL 帧 |
| `ieee802_1x_new_station()` | ap/ieee802_1x.c | 新站点认证 |
| `ieee802_1x_encapsulate_radius()` | ap/ieee802_1x.c | 封装 RADIUS 消息 |

### 5.5 EAP 服务器

| API | 文件 | 作用 |
|-----|------|------|
| `eap_server_sm_init()` | eap_server/eap.h | 初始化 EAP 状态机 |
| `eap_server_sm_step()` | eap_server/eap.h | EAP 状态机步进 |
| `eap_server_sm_deinit()` | eap_server/eap.h | 销毁 EAP 状态机 |
| `eap_get_identity()` | eap_server/eap.h | 获取 EAP 身份 |

### 5.6 RADIUS

| API | 文件 | 作用 |
|-----|------|------|
| `radius_client_init()` | radius/radius_client.h | 初始化 RADIUS 客户端 |
| `radius_client_send()` | radius/radius_client.h | 发送 RADIUS 消息 |
| `radius_client_register()` | radius/radius_client.h | 注册消息处理器 |
| `radius_msg_new()` | radius/radius.h | 创建 RADIUS 消息 |

### 5.7 驱动接口

| API | 文件 | 作用 |
|-----|------|------|
| `struct wpa_driver_ops` | drivers/driver.h | 驱动操作函数表 |
| `.set_ap()` | drivers/driver.h | 设置 AP 参数 |
| `.hapd_send_mgmt_frame()` | drivers/driver.h | 发送管理帧 |
| `.get_hw_feature_data()` | drivers/driver.h | 获取硬件特性 |

### 5.8 事件循环

| API | 文件 | 作用 |
|-----|------|------|
| `eloop_init()` | utils/eloop.h | 初始化事件循环 |
| `eloop_run()` | utils/eloop.h | 运行事件循环 |
| `eloop_register_read_sock()` | utils/eloop.h | 注册 socket 读事件 |
| `eloop_register_timeout()` | utils/eloop.h | 注册超时事件 |
| `eloop_register_signal()` | utils/eloop.h | 注册信号处理 |

### 5.9 密码学

| API | 文件 | 作用 |
|-----|------|------|
| `hmac_sha256()` | crypto/sha256.h | HMAC-SHA256 |
| `aes_encrypt_init/encrypt/deinit` | crypto/aes.h | AES 加密 |
| `crypto_hash_init/update/finish` | crypto/crypto.h | 通用哈希/HMAC |
| `crypto_ec_key_gen/sign/verify` | crypto/crypto.h | EC 密钥操作 |
| `crypto_dh_init/derive_secret` | crypto/crypto.h | DH 密钥交换 |

### 5.10 二层包

| API | 文件 | 作用 |
|-----|------|------|
| `l2_packet_init()` | l2_packet/l2_packet.h | 初始化二层接口 |
| `l2_packet_send()` | l2_packet/l2_packet.h | 发送二层包 |
| `l2_packet_get_own_addr()` | l2_packet/l2_packet.h | 获取本机 MAC |

---

## 6. 模块依赖关系

```
                    hostapd/main.c
                         │
                    hostapd/hostapd.c
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
         src/ap/    src/drivers/  src/radius/
              │          │          │
              ├──────────┘          │
              │                     │
    ┌─────────┼─────────┐          │
    ▼         ▼         ▼          │
src/common/ src/eap_server/       │
    │         │                    │
    │    ┌────┼────┐              │
    │    ▼    ▼    ▼              │
    │  src/eap_common/            │
    │  src/eapol_auth/            │
    │  src/wps/                   │
    │         │                    │
    ▼         ▼                    ▼
src/crypto/ ◄─────────────────────┘
    │
    ├──→ OpenSSL / wolfSSL / GnuTLS / Internal
    │
    └──→ src/tls/ (CONFIG_TLS=internal 时)

底层支撑:
    src/utils/ (eloop, wpabuf, os抽象)
    src/l2_packet/ (二层包收发)
```

---

## 7. 编译配置要点

- **defconfig** — 默认编译配置模板
- **CONFIG_DRIVER_NL80211** — 启用 nl80211 驱动（最常用）
- **CONFIG_TLS=openssl/wolfssl/gnutls/internal** — 选择 TLS/密码学后端
- **CONFIG_WPA3_SAE** — 启用 WPA3-SAE 支持
- **CONFIG_IEEE80211AX** — 启用 Wi-Fi 6 (HE) 支持
- **CONFIG_IEEE80211BE** — 启用 Wi-Fi 7 (EHT) 支持
- **CONFIG_MESH** — 启用 Mesh 网络
- **CONFIG_WPS** — 启用 WPS
- **CONFIG_RADIUS_SERVER** — 启用内置 RADIUS 服务器
- **CONFIG_MACSEC** — 启用 MACsec
- **CONFIG_DPP** — 启用 DPP (Wi-Fi Easy Connect)
