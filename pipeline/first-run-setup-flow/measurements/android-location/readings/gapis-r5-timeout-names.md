## gapis-r5-timeout-ss.log  (32 samples)  image sdk_gphone64_arm64  app uid 10213  Current WebView package (name, version): (com.google.android.webview, 133.0.6943.137)

DNS names asked in the reading: api.ebird.org, content-autofill.googleapis.com, tiles.openfreemap.org

### Outbound connections owned by the app (its uid, or an isolated uid)

| owner | uid | process | proto | destination | name | name from | flows | attributed by | samples |
|---|---|---|---|---|---|---|---|---|---|
| app | 10213 | com.dtgibson.snowraven | tcp | 172.217.117.4:443 | content-autofill.googleapis.com | TLS server name | 1 | socket sample | 31/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | 172.67.74.56:443 | tiles.openfreemap.org | TLS server name | 1 | socket sample | 28/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | 34.193.175.231:443 | api.ebird.org | TLS server name | 1 | socket sample | 1/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2001:4860:4840:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2001:4860:4841:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2001:4860:4842:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2001:4860:4843:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2001:4860:4844:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2001:4860:4845:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2001:4860:4846:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2001:4860:4847:400::]:443 | content-autofill.googleapis.com | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2606:4700:20::681a:617]:443 | tiles.openfreemap.org | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2606:4700:20::681a:717]:443 | tiles.openfreemap.org | DNS answer | 1 | kernel log | 0/32 |
| app | 10213 | com.dtgibson.snowraven | tcp | [2606:4700:20::ac43:4a38]:443 | tiles.openfreemap.org | DNS answer | 1 | kernel log | 0/32 |

### Outbound connections not attributed to a process

| owner | uid | process | proto | destination | name | name from | flows | attributed by | samples |
|---|---|---|---|---|---|---|---|---|---|
| none | | | | | | | | | |

**Reading result.** App-owned names: api.ebird.org; content-autofill.googleapis.com; tiles.openfreemap.org. App-owned connections with no name: 0. Connections not attributed to a process: 0.

### App-owned sockets seen by a sample with no opening in the capture

None.

### Other processes (not the app): names by process

- uid 1051 `binder:453_3; netd`: 10.0.2.3:853; 10.0.2.4:853

