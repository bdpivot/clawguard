# 🛡️ ClawGuard Editions

## Edition Comparison

| Feature | Open Source | Pro | MSP |
|---------|-------------|-----|-----|
| **Price** | Free | $99/mo | Custom |
| **Users** | Single | Single Tenant | Multi-Tenant |
| **Clients** | Unlimited | Unlimited | Unlimited per tenant |
| **Storage** | Local only | Cloud sync | Cloud + isolated |
| **Reports** | Basic | Advanced | White-label |
| **Branding** | ClawGuard | ClawGuard | Your brand |
| **API Access** | No | Limited | Full |
| **Support** | Community | Email | Priority + SLA |

---

## 🆓 Open Source Edition

**For:** Individual consultants, learning, evaluation

**Features:**
- Full assessment dashboard
- Client management (local storage)
- AI opportunity scoring
- Basic report generation
- JSON export

**Limitations:**
- Single user only
- No cloud sync (data stays local)
- No team collaboration
- Community support only

**Run:**
```bash
npm start
# or
CLAWGUARD_EDITION=opensource npm start
```

---

## ⭐ Pro Edition

**For:** Consultants and small consulting firms

**Features:**
Everything in Open Source, plus:
- Cloud sync and backup
- Advanced reporting with recommendations
- Integration with OpenClaw projects
- Email support
- API access for automation

**Ideal For:**
- Independent consultants
- Small consulting practices
- Internal IT teams
- Freelance AI implementers

**Run:**
```bash
CLAWGUARD_EDITION=pro npm start
```

**Pricing:** $99/month

---

## 🏢 MSP Edition

**For:** Managed Service Providers, Agencies, Enterprise

**Features:**
Everything in Pro, plus:
- **Multi-tenant architecture** - Isolated client data
- **White-label branding** - Your logo, colors, domain
- **Custom reporting** - Branded PDF exports
- **API access** - Full programmatic control
- **SSO/SAML** - Enterprise authentication
- **SLA guarantees** - Uptime and response commitments
- **Dedicated support** - Priority response

**Ideal For:**
- Managed Service Providers
- IT consultancies with multiple clients
- Digital agencies offering AI services
- Enterprise internal platforms

**Run:**
```bash
CLAWGUARD_EDITION=msp npm start
```

**Pricing:** Contact for quote (based on tenant count)

---

## 🔧 Configuration

### Environment Variables

```bash
# Edition selection
CLAWGUARD_EDITION=opensource|pro|msp

# Server configuration
PORT=3000

# Pro/MSP: Database (defaults to in-memory for opensource)
DATABASE_URL=postgresql://...

# MSP: Multi-tenant settings
TENANT_ISOLATION=true
DEFAULT_TENANT=default

# MSP: Branding
BRAND_NAME="Your Company"
BRAND_LOGO_URL="https://..."
BRAND_PRIMARY_COLOR="#4f46e5"
```

### MSP Tenant Headers

For multi-tenant operation, clients include tenant identification:

```
X-Tenant-ID: client-tenant-id
Authorization: Bearer tenant-api-key
```

---

## 🚀 Upgrade Path

### Open Source → Pro
1. Sign up at clawguard.ai
2. Export local data (JSON)
3. Import to Pro account
4. Configure cloud sync

### Pro → MSP
1. Contact sales for MSP license
2. Deploy MSP instance (cloud or on-prem)
3. Configure tenant isolation
4. Import existing Pro data as first tenant
5. Set up white-label branding

---

## 📊 Feature Matrix

### Assessment Features

| Feature | OS | Pro | MSP |
|---------|:--:|:---:|:---:|
| Process scoring | ✅ | ✅ | ✅ |
| Opportunity ranking | ✅ | ✅ | ✅ |
| Integration recommendations | ✅ | ✅ | ✅ |
| ROI estimation | ✅ | ✅ | ✅ |
| Custom scoring weights | ❌ | ✅ | ✅ |
| Industry templates | ❌ | ✅ | ✅ |

### Reporting Features

| Feature | OS | Pro | MSP |
|---------|:--:|:---:|:---:|
| Summary reports | ✅ | ✅ | ✅ |
| JSON export | ✅ | ✅ | ✅ |
| PDF export | ❌ | ✅ | ✅ |
| Branded reports | ❌ | ❌ | ✅ |
| Scheduled reports | ❌ | ✅ | ✅ |
| Custom templates | ❌ | ❌ | ✅ |

### Integration Features

| Feature | OS | Pro | MSP |
|---------|:--:|:---:|:---:|
| OpenClaw analysis | ✅ | ✅ | ✅ |
| REST API | ❌ | ⚠️ | ✅ |
| Webhooks | ❌ | ✅ | ✅ |
| SSO/SAML | ❌ | ❌ | ✅ |
| Zapier/Make | ❌ | ✅ | ✅ |

### Support

| Feature | OS | Pro | MSP |
|---------|:--:|:---:|:---:|
| Documentation | ✅ | ✅ | ✅ |
| Community forum | ✅ | ✅ | ✅ |
| Email support | ❌ | ✅ | ✅ |
| Priority support | ❌ | ❌ | ✅ |
| Dedicated CSM | ❌ | ❌ | ✅ |
| SLA | ❌ | ❌ | ✅ |

---

*"AI implementation for the rest of us."*

**ClawGuard** - Choose the edition that fits your practice. 🛡️