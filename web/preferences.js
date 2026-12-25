// Defaults initialize new review contexts. An open document keeps its own view.
const preferenceChoices = {
  startup: ['last', 'documents', 'new'],
  density: ['balanced', 'compact'],
  layout: ['source', 'split', 'markdown', 'editorpreview', 'three'],
  fit: ['page', 'width', 'actual'],
  inspector: ['closed', 'remember', 'open'],
};
function preferences(raw = {}, targets = deliveryStore(null, []).destinations) {
  raw = raw || {};
  const result = {};
  for (const [key, choices] of Object.entries(preferenceChoices))
    result[key] = choices.includes(raw[key]) ? raw[key] : key === 'layout' ? 'split' : choices[0];
  for (const key of ['thumbs', 'wrapped'])
    result[key] = typeof raw[key] === 'boolean' ? raw[key] : true;
  result.lastInspectorOpen = raw.lastInspectorOpen === true;
  result.sidebarChoice = {};
  for (const width of ['desktop', 'laptop', 'tablet'])
    if (typeof raw.sidebarChoice?.[width] === 'boolean')
      result.sidebarChoice[width] = raw.sidebarChoice[width];
  const target =
    targets.find((d) => d.id === raw.destinationId) ||
    targets.find((d) => d.name === raw.destination) ||
    targets[0];
  result.destinationId = target.id;
  // Keep the old display label derived for existing consumers.
  result.destination = target.name;
  const path = typeof raw.folder === 'string' && normalizeFolder(raw.folder);
  result.folder =
    target.folders.find((x) => path && folderKey(x) === folderKey(path)) ||
    path ||
    (target.id === 'workspace' ? '/Documents/Markdown/' : target.folders[1] || '/');
  result.lastDocId = typeof raw.lastDocId === 'string' ? raw.lastDocId : null;
  return result;
}
function initialView(p) {
  return {
    mode: p.layout,
    fit: p.fit,
    thumbs: p.thumbs,
    wrapped: p.wrapped,
    tab: 'editor',
    ratio: 50,
    page: 1,
    zoom: 100,
  };
}
function startupView(p, documents, interrupted) {
  let index = documents.findIndex((d) => d.id === p.lastDocId && usableDoc(d));
  if (index < 0) index = documents.findIndex((d) => d.lifecycle === 'active');
  return {
    index,
    screen: !interrupted && p.startup === 'documents' ? 'documents' : 'workspace',
    stage: interrupted ? 'run' : index < 0 || p.startup === 'new' ? 'import' : 'review',
  };
}
function inspectorDefault(p, remembered) {
  return p.inspector === 'remember' ? !!remembered : p.inspector === 'open';
}
function workspaceText(data) {
  return JSON.stringify(data, (key, v) =>
    ['url', 'demoFailure', 'failOnce'].includes(key) ? undefined : v,
  );
}
function workspaceSize(data) {
  return new TextEncoder().encode(workspaceText(data)).length;
}
function emptyWorkspace() {
  return {
    docs: [],
    runs: [],
    library: initializeLibrary(null, []),
    prefs: preferences(),
    delivery: deliveryStore(null, []),
  };
}
