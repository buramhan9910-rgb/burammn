(function (root) {
  var categories = [
    'Ганцаардал',
    'Гадаадад амьдрах',
    'Өөрийгөө хайх',
    'Өр ба алдаа',
    'Дахин эхлэл',
    'Харилцаа',
    'Талархал'
  ];
  var terms = ['амиа хорлох', 'үхмээр', 'амьдрахыг хүсэхгүй', 'өөрийгөө гэмтээх'];

  function letterHasCrisis(text) {
    var value = String(text || '').toLowerCase();
    return terms.some(function (term) { return value.indexOf(term) !== -1; });
  }

  function letterCreateStatus(text) {
    return letterHasCrisis(text) ? 'withheld' : 'new';
  }

  root.LETTER_CATEGORIES = categories;
  root.letterHasCrisis = letterHasCrisis;
  root.letterCreateStatus = letterCreateStatus;
})(typeof globalThis !== 'undefined' ? globalThis : this);
