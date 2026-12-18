(() => {
  const { esc, dt, api, toast, formatar } = window.AMOTUR;
  const $ = (id) => document.getElementById(id);
  let editando = null;

  async function iniciar() {
    try {
      const r = await api('/api/admin/noticias');
      $('v-login').classList.add('hidden'); $('v-app').classList.remove('hidden');
      $('tbody').innerHTML = r.itens.length ? r.itens.map((n) => `<tr>
        <td><b style="font-weight:600">${esc(n.titulo)}</b>${n.destaque ? ' <span class="status st-ok" style="margin-left:6px">Destaque</span>' : ''}</td>
        <td class="hide-sm">${esc(n.categoria)}</td><td class="hide-sm">${dt(n.data)}</td>
        <td>${n.publicado ? '<span class="status st-ok">Publicada</span>' : '<span class="status st-warn">Rascunho</span>'}</td>
        <td style="text-align:right;white-space:nowrap"><a class="btn btn-line btn-sm" href="/noticias/${encodeURIComponent(n.slug)}" target="_blank">Ver</a>
          <button class="btn btn-line btn-sm" data-ed="${esc(n.id)}">Editar</button>
          <button class="btn btn-danger btn-line btn-sm" data-del="${esc(n.id)}" data-t="${esc(n.titulo)}">Excluir</button></td></tr>`).join('')
        : '<tr><td colspan="5" class="empty">Nenhuma notícia. Clique em “Nova notícia”.</td></tr>';
    } catch (e) {
      $('v-app').classList.add('hidden'); $('v-login').classList.remove('hidden');
    }
  }

  $('f-login').addEventListener('submit', async (e) => {
    e.preventDefault(); $('login-err').classList.add('hidden');
    try { await api('/api/admin/login', { method: 'POST', body: { usuario: $('usuario').value, senha: $('senha').value } }); $('senha').value = ''; iniciar(); }
    catch (err) { $('login-err').textContent = err.message; $('login-err').classList.remove('hidden'); }
  });
  $('sair').onclick = async () => { await api('/api/admin/logout', { method: 'POST' }); iniciar(); };

  function abrirEditor(n = {}) {
    editando = n.id || null;
    $('ed-tit').textContent = editando ? 'Editar notícia' : 'Nova notícia';
    for (const k of ['titulo', 'resumo', 'categoria', 'autor', 'imagem', 'conteudo']) $('e-' + k).value = n[k] || '';
    $('e-data').value = n.data || new Date().toISOString().slice(0, 10);
    $('e-publicado').checked = n.publicado ?? true; $('e-destaque').checked = !!n.destaque;
    $('preview').classList.add('hidden'); $('ed-err').classList.add('hidden');
    $('v-lista').classList.add('hidden'); $('f-ed').classList.remove('hidden'); $('nova').classList.add('hidden');
    scrollTo({ top: 0 });
  }
  const fecharEditor = () => { $('f-ed').classList.add('hidden'); $('v-lista').classList.remove('hidden'); $('nova').classList.remove('hidden'); iniciar(); };

  $('nova').onclick = () => abrirEditor();
  $('voltar').onclick = fecharEditor;
  $('tbody').addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-ed]'), del = e.target.closest('[data-del]');
    if (ed) abrirEditor(await api('/api/admin/noticias/' + encodeURIComponent(ed.dataset.ed)));
    if (del && confirm(`Excluir definitivamente “${del.dataset.t}”? Esta ação não pode ser desfeita.`)) {
      await api('/api/admin/noticias/' + encodeURIComponent(del.dataset.del), { method: 'DELETE' }); toast('Notícia excluída'); iniciar();
    }
  });

  $('e-file').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const fd = new FormData(); fd.append('imagem', f);
    try { const r = await api('/api/admin/upload', { method: 'POST', form: fd }); $('e-imagem').value = r.url; toast('Imagem enviada'); }
    catch (err) { toast(err.message); }
    e.target.value = '';
  });

  $('prever').onclick = () => {
    const p = $('preview'); p.classList.remove('hidden');
    p.innerHTML = `<h2 style="font-size:34px;margin-bottom:16px">${esc($('e-titulo').value)}</h2>
      ${$('e-imagem').value ? `<img src="${esc($('e-imagem').value)}" alt="" style="border-radius:8px;margin-bottom:20px">` : ''}
      <div class="body">${formatar($('e-conteudo').value)}</div>`;
  };

  $('f-ed').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      titulo: $('e-titulo').value, resumo: $('e-resumo').value, categoria: $('e-categoria').value || 'Institucional',
      data: $('e-data').value, autor: $('e-autor').value || 'AMOTUR', imagem: $('e-imagem').value, conteudo: $('e-conteudo').value,
      publicado: $('e-publicado').checked, destaque: $('e-destaque').checked,
    };
    try {
      await api('/api/admin/noticias' + (editando ? '/' + encodeURIComponent(editando) : ''), { method: editando ? 'PUT' : 'POST', body });
      toast('Notícia salva'); fecharEditor();
    } catch (err) { $('ed-err').textContent = err.message; $('ed-err').classList.remove('hidden'); if (err.status === 401) iniciar(); }
  });

  iniciar();
})();
