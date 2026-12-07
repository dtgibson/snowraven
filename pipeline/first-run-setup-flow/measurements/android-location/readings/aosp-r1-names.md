## aosp-r1-ss.log  (16 samples)  image sdk_phone64_arm64  app uid 10152  Current WebView package (name, version): (com.android.webview, 133.0.6943.137)

DNS names asked in the reading: content-autofill.googleapis.com, update.googleapis.com

### Outbound connections owned by the app (its uid, or an isolated uid)

| owner | uid | process | proto | destination | name | name from | flows | attributed by | samples |
|---|---|---|---|---|---|---|---|---|---|
| app | 10152 | com.dtgibson.snowraven | tcp | 172.217.118.4:443 | content-autofill.googleapis.com | TLS server name | 1 | socket sample | 15/16 |
| app | 10152 | com.dtgibson.snowraven | tcp | [2001:4860:4840:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/16 |
| app | 10152 | com.dtgibson.snowraven | tcp | [2001:4860:4841:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/16 |
| app | 10152 | com.dtgibson.snowraven | tcp | [2001:4860:4842:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/16 |
| app | 10152 | com.dtgibson.snowraven | tcp | [2001:4860:4843:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/16 |
| app | 10152 | com.dtgibson.snowraven | tcp | [2001:4860:4844:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/16 |
| app | 10152 | com.dtgibson.snowraven | tcp | [2001:4860:4845:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/16 |
| app | 10152 | com.dtgibson.snowraven | tcp | [2001:4860:4846:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/16 |
| app | 10152 | com.dtgibson.snowraven | tcp | [2001:4860:4847:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/16 |

### Outbound connections not attributed to a process

| owner | uid | process | proto | destination | name | name from | flows | attributed by | samples |
|---|---|---|---|---|---|---|---|---|---|
| none | | | | | | | | | |

**Reading result.** App-owned names: content-autofill.googleapis.com. App-owned connections with no name: 0. Connections not attributed to a process: 0.

### App-owned sockets seen by a sample with no opening in the capture

None.

### Other processes (not the app): names by process

- uid 10103 `com.android.webview:webview_apk; iew:webview_apk`: update.googleapis.com
- uid 1051 `binder:450_4; netd`: 10.0.2.3:853; 10.0.2.4:853

