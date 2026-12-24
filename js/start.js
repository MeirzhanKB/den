// Если при первой загрузке связь оборвалась, пробуем ещё дважды, потом показываем кнопку. Записи при этом не трогаем.
const KEY = 'den-try', n = () => +(sessionStorage.getItem(KEY) || 0);
import('./app.js').then(() => sessionStorage.removeItem(KEY)).catch(() => {
  if (n() < 2) { sessionStorage.setItem(KEY, n() + 1); setTimeout(() => location.reload(), 1200); return; }
  sessionStorage.removeItem(KEY);
  const app = document.getElementById('app'); app.innerHTML = '<div class="start"><div class="in"><h1>Не загрузилось</h1><p>Проверь интернет и попробуй ещё раз.</p></div><div class="foot"><button class="btn go">Обновить</button></div></div>';
  app.querySelector('button').onclick = () => location.reload();
});
