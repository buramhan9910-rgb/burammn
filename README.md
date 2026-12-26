# Buram.mn

Хувийн хуудас. Төлбөрийг [Wire](https://wire.mn) (`https://api.wire.mn`) дамжуулна.

## Төлбөр холбох

Нууц түлхүүрийг код руу бүү хий. Зөвхөн Vercel дээрх орчны хувьсагч.

Vercel → төсөл **burem.mn** → **Settings** → **Environment Variables**. Production болон Preview аль алинд нь нэмнэ.

| Нэр | Хаанаас |
| --- | --- |
| `WIRE_API_KEY` | Wire самбар → төсөл → API keys. `sk_live_…` Нууц түлхүүр. Хөтөч дээр харагдах ёсгүй. |
| `WIRE_WEBHOOK_SECRET` | Webhook үүсгэхэд нэг удаа гарч ирнэ. `whsec_…` |
| `FIREBASE_PROJECT_ID` | `burammn-7389c` |
| `FIREBASE_CLIENT_EMAIL` | Firebase → Project settings → Service accounts → шинэ түлхүүр. JSON доторх `client_email`. |
| `FIREBASE_PRIVATE_KEY` | Тэр JSON доторх `private_key`. Шинэ мөрүүдийг `\n` болгож нэг мөрөнд буулгана. |
| `FIREBASE_STORAGE_BUCKET` | `burammn-7389c.firebasestorage.app` |
| `ORDER_EMAIL_WEBHOOK` | Заавал биш. Имэйл илгээх үйлчилгээ бэлэн болтол хоосон. |

### Wire самбар дээр

1. [wire.mn](https://wire.mn) руу орж төслөө нээнэ. Нэг сайт нэг төсөл.
2. **Connectors** дээр QPay болон карт (PayLink) холбож, энэ төсөлд асаана. Toki, MonPay, StorePay, Pocket хэрэгтэй бол мөн асаана.
3. Орлого орох дансаа холбоно. Үгүй бол төлбөр `403` буцаана.
4. Төслийн **API keys** хуудаснаас нууц түлхүүрээ хуулж `WIRE_API_KEY` болгоно.
5. Webhook хаяг: `https://www.buram.mn/api/wire-webhook`
6. Сонгох үйл явдал: `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`. Төсөлд нэг л webhook хаяг байна.
7. Үүсэхэд гарсан `whsec_…` нууцыг `WIRE_WEBHOOK_SECRET` болгоно. Дахин харагдахгүй.
8. Самбараас хаягаа баталгаажуулна. Wire `endpoint.verification` илгээнэ. Манай хаяг гарын үсэг зөв бол `200` буцаана.
9. Firestore-ийн дүрмийг шинэчилнэ: `npx firebase-tools login` дараа нь `npx firebase-tools deploy --only firestore:rules --project burammn-7389c`

Номын файлыг Firebase Storage дээр хувийн (public биш) байрлуулж, бүтээгдэхүүний «Файлын зам» талбарт тэр замыг бичнэ. Үнэ, идэвхтэй гэснийг админаас заана. Үнэгүй ноорог «Ноорог үүсгэх» товчоор гарч ирнэ.

Имэйл автоматаар явахгүй. `ORDER_EMAIL_WEBHOOK` хоосон үед худалдан авагч захиалгын хуудсаасаа холбоосоо авна.
