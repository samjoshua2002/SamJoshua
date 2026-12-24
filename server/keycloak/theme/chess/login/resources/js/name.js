// Suggests a name, with the picture that goes with it, wherever someone picks one. Without this script the page works the same, only plainer.
addEventListener('DOMContentLoaded', async () => {
  const page = document.body.dataset.pageId ?? '', box = document.querySelector('input[name=username]'); if (!box || box.readOnly || !/register|review|update-profile/.test(page)) return;
  const { avatar, suggest } = await import(new URL('avatar.js', src)), who = document.createElement('div'), group = box.closest('.pf-v5-c-form__group') ?? box.parentElement; who.className = 'who'; who.innerHTML = '<img alt="" width="84" height="84"><div><p>Your picture follows your name.</p><button type="button">Suggest another</button></div>'; group.before(who);
  const img = who.querySelector('img'), paint = () => { img.src = avatar(box.value.trim() || 'Pawn'); }; box.addEventListener('input', paint); who.querySelector('button').onclick = () => { box.value = suggest(); box.dispatchEvent(new Event('input', { bubbles: true })); }; if (!box.value) box.value = suggest(); paint();
});
const src = document.currentScript.src;
