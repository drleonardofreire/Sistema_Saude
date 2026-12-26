# Deploy Web e Builds Mobile (EAS) — Jaleco Digital

Guia para exportar a versão **Web** e gerar os binários **Android (`.aab` / `.apk`)** e **iOS (`.ipa`)** usando o [eas.json](file:///c:/Users/Leonardo/Desktop/Sistema_Saude/app/eas.json) e [app.json](file:///c:/Users/Leonardo/Desktop/Sistema_Saude/app/app.json).

---

## 1. Preparação de Variáveis (`app/.env` ou EAS Secrets)

Antes de gerar builds de produção, defina a URL HTTPS pública da API e o DSN do Sentry:

```env
EXPO_PUBLIC_API_URL=https://api.jalecodigital.com.br/api/v1
EXPO_PUBLIC_SENTRY_DSN=<sua-dsn-sentry-opcional>
```

No EAS, você também pode salvar esses valores com `eas env:create`.

---

## 2. Publicação da Versão Web

Dentro de `app/` no PowerShell:

```powershell
cd app
npx expo export -p web
```

O comando gera a pasta estática `app/dist/`, pronta para hospedar em **Vercel**, **Cloudflare Pages**, **Netlify** ou **Render Static Site** (com fallback de SPA para `index.html`).

---

## 3. Builds Mobile com EAS (PowerShell)

### 3.1 Instalar/atualizar EAS CLI e autenticar
```powershell
npm install -g eas-cli
eas login
cd app
eas build:configure
```

### 3.2 Build de Teste Fechado (`preview` — APK Android / Ad-hoc iOS)
```powershell
# APK instalável direto no Android para testes internos
eas build --platform android --profile preview

# Build interno iOS (exige conta Apple Developer)
eas build --platform ios --profile preview
```

### 3.3 Build de Produção (`production` — `.aab` Google Play e `.ipa` App Store)
```powershell
# Android App Bundle (.aab) para Google Play Console
eas build --platform android --profile production

# iOS (.ipa) para App Store Connect / TestFlight
eas build --platform ios --profile production
```

### 3.4 Envio para Teste Fechado (`eas submit`)
```powershell
# Enviar .aab para faixa de Teste Interno / Fechado na Google Play
eas submit --platform android --profile production

# Enviar .ipa para TestFlight na App Store Connect
eas submit --platform ios --profile production
```
