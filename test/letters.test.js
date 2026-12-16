import test from 'node:test';
import assert from 'node:assert/strict';
import '../letters-shared.js';

test('crisis phrases default to withheld, including a capital first letter', () => {
  assert.equal(letterHasCrisis('Өнөөдөр амиа хорлох тухай бодлоо'), true);
  assert.equal(letterHasCrisis('Үхмээр санагдаж байна'), true);
  assert.equal(letterHasCrisis('Амьдрахыг хүсэхгүй байна'), true);
  assert.equal(letterHasCrisis('өөрийгөө гэмтээх гэж байсан'), true);
  assert.equal(letterCreateStatus('үхмээр'), 'withheld');
});

test('an ordinary letter stays new', () => {
  assert.equal(letterHasCrisis('Өнөөдөр ганцаараа байсан ч боссон.'), false);
  assert.equal(letterCreateStatus('Баярлалаа, дахин эхэллээ.'), 'new');
});
