# 서명 키

`brigade-release.p12.enc` 는 APK 서명 키(PKCS12)를 AES-256으로 암호화한 파일이다.
비밀문구가 없으면 풀 수 없으므로 공개 저장소에 있어도 된다.

- 비밀문구는 GitHub 저장소의 **Settings > Secrets and variables > Actions** 에 `SIGNING_PASSPHRASE` 라는 이름으로 등록한다.
- 같은 비밀문구가 키 저장소 비밀번호와 키 비밀번호도 겸한다. 별칭은 `brigade`.
- 비밀문구는 GitHub에서 다시 꺼내 볼 수 없다. 저장소 주인이 따로 안전한 곳에 보관한다.
  이 파일과 비밀문구만 있으면 키를 되살릴 수 있다.
- 인증서 SHA-256 지문: `64:89:C3:28:64:46:CB:8A:80:49:6E:42:5D:8A:4A:69:8C:E4:4D:C3:7A:27:50:E5:47:32:F9:A3:43:23:76:A8`

직접 풀어 볼 때:

```
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in brigade-release.p12.enc -out brigade-release.p12
```

예전 키(`brigade-debug.jks`)는 저장소에 비밀번호와 함께 공개되어 있었으므로 2026-12-18에 폐기했다.
그 키로 서명된 APK는 새 키로 설치한 앱 위에 업데이트로 깔리지 않는다.
