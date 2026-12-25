module.exports = async ({ call, js, click, assert, wait }) => {
  const ok = async (s) => assert(await js(s), s);
  const key = async (key, windowsVirtualKeyCode) => {
    for (const type of ['keyDown', 'keyUp'])
      await call('Input.dispatchKeyEvent', {
        type,
        key,
        code: key,
        windowsVirtualKeyCode,
        text: key === 'Enter' && type === 'keyDown' ? '\r' : '',
      });
    await wait(70);
  };
  const enter = async (s) => {
    await js(`$(${JSON.stringify(s)}).focus()`);
    await key('Enter', 13);
  };
  await key('Tab', 9);
  await enter('[data-action="nav:documents"]');
  await ok('$(".sidebar .nav[aria-current]").dataset.action==="nav:documents"');
  await ok(
    '$(".doc-name").getAttribute("aria-expanded")==="false" && $("th[aria-sort]").getAttribute("aria-sort")==="descending"',
  );
  await enter('.doc-name');
  await ok('$(".doc-name").getAttribute("aria-expanded")==="true"');
  await key('Escape', 27);
  await ok('document.activeElement.matches(".doc-name")');
  await js('$("[data-select]").click()');
  await ok(
    '$("#all-matching").indeterminate && $("#library-count").getAttribute("role")==="status"',
  );
  await enter('[data-action="settings"]');
  await enter('[data-action="section:storage"]');
  await ok('$(".settings-tab[aria-current]").dataset.action==="section:storage"');
  await enter('[data-action="restore-workspace"]');
  await ok(
    '$("#continue-restore").disabled && $("#restore-file").getAttribute("aria-describedby")==="manage-error"',
  );
  const { nodes } = await call('Accessibility.getFullAXTree');
  assert(
    nodes.some(
      (n) =>
        n.role.value === 'dialog' &&
        n.name.value === 'Restore workspace' &&
        n.description?.value.includes('JSON'),
    ),
  );
  assert(
    nodes.some(
      (n) =>
        n.name?.value === 'Review replacement' &&
        n.properties?.some((p) => p.name === 'disabled' && p.value.value),
    ),
  );
  await js(
    '(()=>{const x=new DataTransfer();x.items.add(new File(["{"],"broken.json"));const input=$("#restore-file");input.files=x.files;input.dispatchEvent(new Event("change"))})()',
  );
  await wait(200);
  await ok(
    '$("#restore-file").getAttribute("aria-invalid")==="true"&&$("#manage-error").getAttribute("role")==="alert"',
  );
  await key('Escape', 27);
  await ok('document.activeElement.dataset.action==="restore-workspace"');
  await enter('[data-action="clear-workspace"]');
  await ok('$("#commit-workspace").disabled && document.activeElement.closest("#modal")!==null');
  await key('Escape', 27);
  await ok('document.activeElement.dataset.action==="clear-workspace" && docs.length>0');
  const contrast = await js(`(()=>{
 const value=key=>getComputedStyle(document.documentElement).getPropertyValue('--'+key).trim();
 const lum=k=>value(k).slice(1).match(/../g).map(x=>parseInt(x,16)/255).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
 return ['text','secondary','muted','accent','warning','green','cyan'].map(k=>[k,+((lum(k)+.05)/(lum('panel')+.05)).toFixed(2)])
})()`);
  console.log(contrast);
  assert(contrast.every((x) => x[1] >= 4.5));
  console.log(
    'PASS keyboard, mixed selection, accessible names, dialog description, invalid file association, Escape and contrast sample',
  );
};
