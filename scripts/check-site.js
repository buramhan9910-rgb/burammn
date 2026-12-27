const fs = require('fs');
const path = require('path');

const pages = {
  '/': 'buram_v4.html',
  '/about': 'about.html',
  '/nom': 'nom.html',
  '/bichver': 'bichver.html',
  '/video': 'video.html',
  '/surgalt': 'surgalt.html',
  '/zahidal': 'letters.html',
  '/yariltsah': 'yariltsah.html',
  '/shop': 'catalog.html'
};

const required = {
  'buram_v4.html': ['Чиний дотно найз', 'хөгжилтэй,', 'байлаа.', 'Миний тухай дэлгэрэнгүй', 'Надтай хамт байгаарай.'],
  'about.html': ['Би гурван хүүтэй ээж.', 'Чи ганцаараа биш шүү.', 'Батмөнх Бурмаа'],
  'nom.html': ['Хичээхгүй байх эрх', 'Оршлоос унших'],
  'letters.html': ['Энэ бол зүгээр л чамайг сонсох орон зай.', 'Имэйл чинь хаана ч гарахгүй.'],
  'yariltsah.html': ['Төлбөртэй үйлчилгээ · Төлбөрийн мэдээллийг цаг баталгаажуулах үед илгээнэ'],
  'catalog.html': ['Удахгүй энд Бурмаагийн сонгосон бүтээгдэхүүн, дэвтэр, дэлгүүрийн холбоосууд орно.']
};

let failed = false;
for (const [route, file] of Object.entries(pages)) {
  if (!fs.existsSync(path.join(__dirname, '..', file))) {
    console.error('missing', route, file);
    failed = true;
  }
}
for (const [file, lines] of Object.entries(required)) {
  const text = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  for (const line of lines) {
    if (!text.includes(line)) {
      console.error('missing text in', file, line);
      failed = true;
    }
  }
  if (text.includes('1800-2000') || text.includes('СЭМҮТ')) {
    console.error('helpline leaked into', file);
    failed = true;
  }
}
const book = fs.readFileSync(path.join(__dirname, '..', 'data/book-free.json'), 'utf8');
if (book.includes('Үхвэл үх дээ') || book.includes('Редакторын')) {
  console.error('locked manuscript text leaked into free chapters');
  failed = true;
}
if (failed) process.exit(1);
console.log('site check passed');
