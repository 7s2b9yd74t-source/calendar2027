const year = 2027;
let month = 0;
const photos = [];   // 每個月各自的照片
const names = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const page = document.querySelector('.page');
const photo = document.querySelector('.photo');
const grid = document.querySelector('.grid');

function render() {
  document.querySelector('h1').innerHTML =
    `${names[month]} <span>${year}</span>`;

  // 清掉舊日期，保留 7 個星期格
  while (grid.children.length > 7) grid.lastElementChild.remove();

  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  for (let i = 0; i < firstDay + days; i++) {
    const cell = document.createElement('div');
    if (i >= firstDay) cell.textContent = i - firstDay + 1;
    grid.appendChild(cell);
  }

   // 有自己選的照片就用它，否則用網站上的
  const src = photos[month] || `${month + 1}.jpeg`;
  photo.style.backgroundImage = `url(${src})`;
  photo.textContent = '';
}

let busy = false;   // 翻頁中不重複觸發

// 在原頁面上疊一張複製頁，只露出指定的半邊
function layer(copy, half) {
  Object.assign(copy.style, {
    position: 'absolute', margin: '0',
    left: page.offsetLeft + 'px', top: page.offsetTop + 'px',
    width: page.offsetWidth + 'px', height: page.offsetHeight + 'px',
    clipPath: half,
    backfaceVisibility: 'hidden', webkitBackfaceVisibility: 'hidden'
  });
  document.body.appendChild(copy);
  return copy;
}

const turn = deg => `perspective(2000px) rotateX(${deg}deg)`;

function flip(step) {
  const next = month + step;
  if (busy || next < 0 || next > 11) return;
  busy = true;

  const oldPage = page.cloneNode(true);
  month = next;
  render();
  const newPage = page.cloneNode(true);

  const top = 'inset(0 0 50% 0)';
  const bottom = 'inset(50% 0 0 0)';
  const still = layer(oldPage, step > 0 ? top : bottom);
  const front = layer(oldPage.cloneNode(true), step > 0 ? bottom : top);
  const back = layer(newPage, step > 0 ? top : bottom);

  const angle = step * 180;
  const timing = { duration: 1500, easing: 'ease-in-out', fill: 'both' }; //翻頁速度單位是毫秒
  front.animate([{ transform: turn(0) }, { transform: turn(angle) }], timing);
  back.animate([{ transform: turn(-angle) }, { transform: turn(0) }], timing)
    .onfinish = () => {
      still.remove();
      front.remove();
      back.remove();
      busy = false;
    };
}

document.querySelector('#prev').addEventListener('click', () => flip(-1));
document.querySelector('#next').addEventListener('click', () => flip(1));

// 手機、iPad 左右滑動翻頁
let startX = 0;
page.addEventListener('touchstart', e => startX = e.touches[0].clientX);
page.addEventListener('touchend', e => {
  const move = e.changedTouches[0].clientX - startX;
  if (Math.abs(move) > 50) flip(move < 0 ? 1 : -1);
});

// 換照片
const input = document.createElement('input');
input.type = 'file';
input.accept = 'image/*';
photo.addEventListener('click', () => input.click());
let db;
const request = indexedDB.open('calendar2027', 1);

// 第一次使用時，建立放照片的「抽屜」
request.onupgradeneeded = () => request.result.createObjectStore('photos');

// 打開網頁時，把存過的照片拿出來
request.onsuccess = () => {
  db = request.result;
  db.transaction('photos').objectStore('photos').openCursor().onsuccess = e => {
    const cursor = e.target.result;
    if (!cursor) return render();   // 全部讀完，更新畫面
    photos[cursor.key] = URL.createObjectURL(cursor.value);
    cursor.continue();
  };
};

// 選照片時：顯示並儲存
input.addEventListener('change', () => {
  const file = input.files[0];
  if (!file) return;
  photos[month] = URL.createObjectURL(file);
  if (db) {
    db.transaction('photos', 'readwrite').objectStore('photos').put(file, month);
  }
  render();
  input.value = '';
});
render();
// 產生 12 頁並開啟列印視窗
const printArea = document.createElement('div');
printArea.id = 'print';
document.body.appendChild(printArea);

document.querySelector('#pdf').addEventListener('click', () => {
  const current = month;       // 記住目前看的月份
  printArea.innerHTML = '';

  for (month = 0; month < 12; month++) {
    render();
    const copy = page.cloneNode(true);
    copy.querySelector('.photo').textContent = '';  // 不印提示文字
    printArea.appendChild(copy);
  }

  month = current;
  render();
  setTimeout(() => window.print(), 500);  // 等照片載入
});
for (let m = 1; m <= 12; m++) new Image().src = `${m}.jpeg`;