window.__ModuleLoader__.load({
  id: 'dsh-integration-organizer',
  factory(require) {
    const React = require('react'), h = React.createElement;
    const NS = 'integration-organizer-live';
    const dicts = {
      zh: {
        title:'集成分类', note:'在此管理分类名称、入口归属和显示顺序，保存后应用到左侧导航。',
        local:'布局由 DSH 保存，同一 DSH 实例的浏览器共用。新入口进入未分类；未知入口改名后可能需要重新归类。', saving:'正在保存…', storageUnavailable:'DSH 配置尚未就绪、只读或正在保存，请稍后重试。',
        add:'新建分类', save:'保存并应用', cancel:'取消修改', reset:'恢复默认草稿', name:'分类名称', remove:'删除分类', up:'上移', down:'下移', move:'移到分类',
        ready:'修改后点击保存并应用。', dirty:'有未保存的修改。', saved:'已保存并应用到真实导航',
        invalid:'分类名称不能为空、重复或超过 60 字。', conflict:'其他页面已修改布局，请先取消修改再重试。', failed:'保存失败：', corrupt:'已保存的布局损坏，当前显示默认布局；保存将替换损坏数据。',
        fallback:'未分类', personal:'个人', ai:'AI 配置', tools:'工具与连接', automation:'自动化', data:'数据与会话', appearance:'界面与外观', newGroup:'新分类',
        empty:'暂无入口，可通过其他入口右侧的分类选择框移入。', unavailable:'暂不可用', deleteAsk:'删除分类并将其中入口移至未分类？', resetAsk:'将草稿恢复默认分组？需要保存才能生效。',
        scan:'尚未识别设置导航，请打开或重新打开设置。', active:'真实导航已接入', manage:'分类管理',
        unsupported:'导航结构不兼容，未修改原导航。', unknown:'入口', draftLost:'离开本页会丢弃未保存的草稿。'
      },
      en: {
        title:'Integration organizer', note:'Manage group names, entry assignments and display order here. Save to apply changes to the navigation.',
        local:'Saved by DSH and shared by browsers connected to this instance. New entries go to Unassigned. Renamed unknown entries may need reassignment.', saving:'Saving…', storageUnavailable:'DSH settings are loading, read-only, or saving. Please retry later.',
        add:'New group', save:'Save and apply', cancel:'Discard changes', reset:'Reset draft', name:'Group name', remove:'Delete group', up:'Move up', down:'Move down', move:'Move to group',
        ready:'Save to apply your changes.', dirty:'Unsaved changes.', saved:'Saved and applied to real navigation',
        invalid:'Group names must be unique, nonempty and at most 60 characters.', conflict:'Another page changed the layout. Discard changes before retrying.', failed:'Save failed: ', corrupt:'Saved layout is invalid. Defaults are shown; saving replaces the invalid data.',
        fallback:'Unassigned', personal:'Personal', ai:'AI configuration', tools:'Tools and connections', automation:'Automation', data:'Data and sessions', appearance:'Appearance', newGroup:'New group',
        empty:'No entries. Move an entry here using its group selector.', unavailable:'Unavailable', deleteAsk:'Delete this group and move its entries to Unassigned?', resetAsk:'Reset the draft to defaults? Save is still required.',
        scan:'Navigation not detected. Open or reopen Settings.', active:'Real navigation connected', manage:'Manage groups',
        unsupported:'Unsupported navigation structure; original navigation retained.', unknown:'Entry', draftLost:'Leaving this page discards unsaved edits.'
      }
    };
    const aliases = [
      ['account',/^(账号|账户|余额|account|balance)$/i], ['general',/^(通用|常规|偏好|general|preferences)$/i],
      ['models',/^(模型|models)$/i], ['agent-presets',/^(agent 预设|agent presets)$/i], ['skills-manager',/^(技能|skills)$/i],
      ['mcp',/^(mcp 管理|mcp manager|mcp)$/i], ['scheduled-tasks',/^(定时任务|scheduled tasks)$/i],
      ['archive-manager',/^(归档会话|archived sessions|归档|archive)$/i], ['dsh-cli-workbench.settings',/^cli workbench( 设置| settings)?$/i],
      ['better-sidebar',/^(侧边卡片|侧边卡片设置|side card|sidebar cards)$/i], ['codex-ui',/^codex ui$/i],
      ['integration-organizer',/^(集成分类|integration organizer)$/i]
    ];
    const clone = v => JSON.parse(JSON.stringify(v));
    function validate(v) {
      if(!v || v.version!==1 || !Array.isArray(v.groups) || !v.groups.length || v.groups.length>100) throw Error('Invalid layout');
      const ids=new Set(), names=new Set(), items=new Set();
      for(const g of v.groups){
        if(!g || typeof g.id!=='string' || !g.id || ids.has(g.id) || typeof g.name!=='string' || !g.name.trim() || g.name.length>60 || names.has(g.name.trim()) || !Array.isArray(g.items))throw Error('Invalid group name or identity');
        ids.add(g.id);names.add(g.name.trim());
        for(const id of g.items){if(typeof id!=='string'||!id||items.has(id))throw Error('Duplicate entry');items.add(id);}
      }
      if(!ids.has('unassigned'))throw Error('Missing unassigned group');
      return v;
    }
    function move(v,id,gid,before){
      if(id===before)return;
      const dest=v.groups.find(g=>g.id===gid);if(!dest)return;
      for(const g of v.groups)g.items=g.items.filter(x=>x!==id);
      const pos=before?dest.items.indexOf(before):-1;
      dest.items.splice(pos<0?dest.items.length:pos,0,id);
    }
    const css = [
      '.io-page{max-width:900px;padding:24px;color:var(--dsw-alias-label-primary);font-size:14px}.io-page h2{font-size:20px}.io-note{color:var(--dsw-alias-label-secondary);line-height:1.65}',
      '.io-toolbar,.io-head,.io-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.io-toolbar{margin:16px 0}.io-page button,.io-page input,.io-page select{font:inherit;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:7px;padding:7px 9px;max-width:100%;box-sizing:border-box}.io-page button{cursor:pointer}.io-page button:hover{background:var(--dsw-alias-interactive-bg-hover)}.io-page button:disabled{opacity:.4;cursor:default}.io-page :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.io-group{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;margin:14px 0;overflow:hidden}.io-head{padding:12px;background:var(--dsw-alias-bg-layer-2)}.io-head input{flex:1;min-width:100px;width:140px}.io-body{padding:8px}.io-row{padding:9px 4px;border-bottom:1px solid var(--dsw-alias-border-l1)}.io-row:last-child{border:0}.io-name{flex:1;min-width:100px}.io-id{display:block;font-size:11px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}.io-error{color:var(--dsw-alias-state-error-primary)}.io-empty{padding:10px;color:var(--dsw-alias-label-secondary)}.io-page select{max-width:160px}.io-status{min-height:22px}',
      '[data-io-nav]{display:flex!important;flex-direction:column!important}[data-io-nav] > [data-dcu-group-header]{display:none!important}[data-io-nav] > [data-dcu-group-empty]{display:none!important}',
      '[data-io-nav] > .io-nav-heading{display:flex;align-items:center;gap:6px;flex:none;padding:14px 10px 6px;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:default;overflow-wrap:anywhere}[data-io-nav] > [data-io-entry]{cursor:default}[data-io-nav] > .io-nav-heading:focus-visible{outline:2px solid var(--dsw-alias-brand-primary)}',
      '[data-io-nav] > .io-nav-status{font-size:12px;padding:8px;color:var(--dsw-alias-label-secondary);white-space:normal}[data-io-nav] > .io-nav-status[role=alert]{color:var(--dsw-alias-state-error-primary)}',
      '.io-page{margin:0 auto;padding:28px 30px 40px;max-width:860px;line-height:1.5}.io-page *{box-sizing:border-box}.io-page h2{margin:0;font-size:24px;font-weight:650;letter-spacing:-.5px}.io-intro{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:22px}.io-subtitle{margin:8px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px;max-width:500px}.io-badge{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;border:1px solid var(--dsw-alias-border-l1);border-radius:20px;padding:5px 10px;font-size:12px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}.io-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-success-primary)}',
      '.io-toolbar{gap:8px;padding:12px 0;margin:0 0 4px;border-top:1px solid var(--dsw-alias-border-l1)}.io-toolbar .io-primary{margin-left:auto;background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground)}.io-toolbar .io-primary:hover{background:var(--dsw-alias-button-primary-hover)}.io-page button{min-height:32px;font-size:12px;transition:background .12s,border-color .12s}.io-page button:disabled{opacity:.35}.io-toolbar .io-reset{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}',
      '.io-status{font-size:12px;color:var(--dsw-alias-label-secondary);padding:4px 0 10px;min-height:30px}.io-group{margin:12px 0 18px;border-radius:14px;background:var(--dsw-alias-bg-layer-1)}.io-head{gap:7px;padding:12px 14px;background:var(--dsw-alias-bg-layer-2);border-bottom:1px solid var(--dsw-alias-border-l1)}.io-group-index{color:var(--dsw-alias-label-tertiary);font-size:11px;font-variant-numeric:tabular-nums;min-width:20px}.io-head input{background:transparent;border-color:transparent;font-weight:600;font-size:14px;padding-left:4px;min-height:32px}.io-head input:hover,.io-head input:focus{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}.io-count{font-size:11px;color:var(--dsw-alias-label-secondary);padding:2px 7px;border-radius:12px;border:1px solid var(--dsw-alias-border-l1);font-variant-numeric:tabular-nums}.io-page .io-icon-button{min-width:30px;padding:4px 7px;background:transparent;border-color:transparent}.io-page .io-delete{color:var(--dsw-alias-label-tertiary);margin-left:3px}.io-page .io-delete:not(:disabled):hover{color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover-danger)}',
      '.io-body{padding:2px 14px}.io-row{gap:6px;padding:12px 2px;flex-wrap:nowrap;min-height:58px}.io-name{font-size:13px;min-width:0;overflow-wrap:anywhere}.io-id{font-size:11px;margin-top:3px}.io-entry-symbol{width:28px;height:28px;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-right:7px;color:var(--dsw-alias-label-tertiary);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;font-size:14px}.io-row select{font-size:12px;width:142px;min-height:32px;background:var(--dsw-alias-bg-layer-2);border-color:transparent;cursor:pointer}.io-row select:hover{border-color:var(--dsw-alias-border-l2)}.io-empty{margin:0;padding:22px 12px;font-size:12px;text-align:center}.io-details{margin-top:20px;padding:12px 0;border-top:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);font-size:12px}.io-details summary{cursor:pointer;width:fit-content}.io-details p{line-height:1.7;margin:10px 0}.io-error{color:var(--dsw-alias-state-error-primary)}',
      '@media(max-width:600px){.io-page{padding:18px 12px}.io-intro{flex-direction:column;gap:10px}.io-head{padding:10px 8px;gap:3px}.io-body{padding:2px 8px}.io-row select{width:108px}.io-entry-symbol{display:none}.io-page .io-icon-button{min-width:26px;padding:4px}.io-head input{width:90px}.io-toolbar{gap:5px}.io-toolbar button{padding:6px 8px}}'
    ].join('\n');
    return {inject:['slots','locale','configForms'],apply(ctx){
      ctx.effect(()=>ctx.locale.register(NS,'zh',dicts.zh));ctx.effect(()=>ctx.locale.register(NS,'en',dicts.en));
      const t=ctx.locale.bind(NS), listeners=new Set();
      const form=ctx.configForms.get('integration-organizer');
      let raw, layout, failure='', narrow=false, mounted=null, stopped=false, frame=0, revision=0, ready=false, saving=false;
      const live=new Map();
      function defaults(){return {version:1,groups:[
        {id:'personal',name:t('personal'),items:['account','general']},
        {id:'ai',name:t('ai'),items:['models','agent-presets','skills-manager']},
        {id:'tools',name:t('tools'),items:['mcp','dsh-cli-workbench.settings']},
        {id:'automation',name:t('automation'),items:['scheduled-tasks']},
        {id:'data',name:t('data'),items:['archive-manager']},
        {id:'appearance',name:t('appearance'),items:['better-sidebar','codex-ui','integration-organizer']},
        {id:'unassigned',name:t('fallback'),items:[]}
      ]};}
      layout=defaults();
      function emit(){revision++;listeners.forEach(fn=>fn());}
      function merged(v){const next=clone(v), assigned=new Set(next.groups.flatMap(g=>g.items));for(const id of live.keys())if(!assigned.has(id))next.groups.find(g=>g.id==='unassigned').items.push(id);return next;}
      async function persist(next,expected){
        validate(next);if(!ready||saving||expected===undefined||!form.getSnapshot().writable)throw Error(t('storageUnavailable'));
        saving=true;emit();
        try{const ok=await form.mutate([{op:'set',path:['layout'],value:next}],expected);if(!ok)throw Error(t('conflict'));failure='';}
        finally{saving=false;emit();schedule();}
      }
      function accept(){
        const snapshot=form.getSnapshot();ready=snapshot.status==='ready'&&snapshot.revision!==undefined;
        if(ready){raw=snapshot.revision;try{layout=snapshot.value?.layout?.version!==undefined?validate(snapshot.value.layout):defaults();failure='';}catch{layout=defaults();failure=t('corrupt');}}
        else if(snapshot.status==='unavailable')failure=t('storageUnavailable');
        emit();schedule();
      }
      ctx.effect(()=>form.subscribe(accept));
      accept();
      function schedule(){if(!stopped&&!frame)frame=requestAnimationFrame(()=>{frame=0;sync();});}
      function style(el,name,value,priority=''){if(el.style.getPropertyValue(name)!==value||el.style.getPropertyPriority(name)!==priority)el.style.setProperty(name,value,priority);}
      function label(btn){return (btn.querySelector('[class*="navLabel"]')?.textContent||btn.textContent||'').trim();}
      function identity(btn,text){return btn.getAttribute('data-settings-section')||aliases.find(x=>x[1].test(text))?.[0]||'label:'+text;}
      function status(text,isError=false){if(mounted){mounted.status.textContent=text;mounted.status.setAttribute('role',isError?'alert':'status');}}
      function cleanupNav(){if(!mounted)return;const old=mounted;mounted=null;old.observer.disconnect();old.headings.forEach(el=>el.remove());old.status.remove();old.nav.removeAttribute('data-io-nav');for(const [btn,s]of old.original){btn.removeAttribute('data-io-entry');btn.style.setProperty('order',s.order,s.priority);if(!s.order)btn.style.removeProperty('order');}live.clear();emit();}
      function bind(nav){
        const statusEl=document.createElement('div');statusEl.className='io-nav-status';statusEl.setAttribute('aria-live','polite');
        const state={nav,status:statusEl,headings:new Map(),original:new Map(),observer:null};mounted=state;
        nav.setAttribute('data-io-nav','');nav.appendChild(statusEl);
        state.observer=new MutationObserver(schedule);state.observer.observe(nav,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style','class','aria-current']});
      }
      function sync(){
        narrow=window.innerWidth<768;
        const candidate=narrow?null:document.querySelector('[data-shortcut-modal="settings"] > nav [class*="navList"]');
        const nav=candidate&&[...candidate.children].some(x=>x.tagName==='BUTTON')?candidate:null;
        if(nav!==mounted?.nav){cleanupNav();if(nav)bind(nav);}
        if(!mounted)return;
        const s=mounted, buttons=[...s.nav.children].filter(x=>x.tagName==='BUTTON'&&!x.classList.contains('io-nav-heading'));
        let changed=false;const present=new Set();
        for(const btn of buttons){const text=label(btn);if(!text)continue;const rootId=identity(btn,text);let id=rootId,duplicate=2;while(present.has(id))id=rootId+'#'+duplicate++;present.add(id);if(!s.original.has(btn))s.original.set(btn,{order:btn.style.getPropertyValue('order'),priority:btn.style.getPropertyPriority('order')});if(live.get(id)?.button!==btn||live.get(id)?.label!==text){live.set(id,{button:btn,label:text});changed=true;}if(btn.getAttribute('data-io-entry')!==id)btn.setAttribute('data-io-entry',id);}
        for(const id of live.keys())if(!present.has(id)){live.delete(id);changed=true;}
        const result=merged(layout);
        // Restore our inline order after Codex UI's child-list regrouping.
        // Codex UI 2.4.24 does not regroup on style changes; this avoids an observer loop.
        result.groups.forEach((g,gi)=>{let header=s.headings.get(g.id);if(!header){header=document.createElement('div');header.className='io-nav-heading';header.setAttribute('data-io-group',g.id);s.headings.set(g.id,header);s.nav.appendChild(header);}const visible=g.items.map(id=>live.get(id)).filter(Boolean).filter(x=>getComputedStyle(x.button).display!=='none');const text=g.name+' · '+visible.length;if(header.textContent!==text)header.textContent=text;style(header,'order',String(100+gi*10000),'important');style(header,'display',!visible.length&&g.id!=='unassigned'?'none':'flex');g.items.forEach((id,index)=>{const item=live.get(id);if(item)style(item.button,'order',String(101+gi*10000+index),'important');});});
        for(const [id,el]of s.headings)if(!result.groups.some(g=>g.id===id)){el.remove();s.headings.delete(id);}
        style(s.status,'order','0','important');
        if(!s.status.textContent&&failure)status(failure,true);
        style(s.status,'display',s.status.textContent?'block':'none');
        if(changed)emit();
      }
      ctx.effect(()=>{const styleEl=document.createElement('style');styleEl.textContent=css;document.head.appendChild(styleEl);const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});window.addEventListener('resize',schedule);schedule();return()=>{stopped=true;observer.disconnect();window.removeEventListener('resize',schedule);if(frame)cancelAnimationFrame(frame);cleanupNav();styleEl.remove();};});
      function Page(){
        const tick=React.useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn);},()=>revision);
        React.useSyncExternalStore(fn=>ctx.locale.subscribe(fn),()=>ctx.locale.getSnapshot());
        const [draft,setDraft]=React.useState(()=>merged(layout)),[dirty,setDirty]=React.useState(false),[message,setMessage]=React.useState('');
        const base=React.useRef(raw);
        React.useEffect(()=>{if(!dirty){setDraft(merged(layout));base.current=raw;}},[tick,dirty]);
        function change(fn){if(saving||!ready)return;setDraft(previous=>{const next=clone(previous);fn(next);return next;});setDirty(true);setMessage('');}
        function groupShift(id,delta){change(v=>{const i=v.groups.findIndex(g=>g.id===id),j=i+delta;if(j>=0&&j<v.groups.length){const[g]=v.groups.splice(i,1);v.groups.splice(j,0,g);}});}
        async function save(){try{if(failure===t('corrupt')&&!window.confirm(t('resetAsk')))return;const next=merged(draft);for(const g of next.groups)g.name=g.name.trim();try{validate(next);}catch{throw Error(t('invalid'));}await persist(next,base.current);base.current=raw;setDirty(false);setMessage(t('saved'));}catch(e){setMessage(t('failed')+e.message);}}
        function button(text,fn,disabled=false,props={}){const icon=text==='↑'||text==='↓'||text===t('remove');return h('button',{type:'button',onClick:fn,disabled:disabled||saving||!ready||!form.getSnapshot().writable,className:icon?'io-icon-button'+(text===t('remove')?' io-delete':''):'',...props},text===t('remove')?'×':text);}
        return h('section',{className:'io-page'},h('div',{className:'io-intro'},h('div',null,h('h2',null,t('title')),h('p',{className:'io-subtitle'},t('note'))),h('span',{className:'io-badge',role:'status'},mounted?h('span',{className:'io-dot','aria-hidden':true}):null,mounted?String(live.size)+' '+t('unknown'):t('scan'))),
          h('div',{className:'io-toolbar'},button(t('add'),()=>change(v=>{let i=1;while(v.groups.some(g=>g.name===t('newGroup')+' '+i))i++;v.groups.push({id:crypto.randomUUID(),name:t('newGroup')+' '+i,items:[]});}),draft.groups.length>=100),button(saving?t('saving'):t('save'),save,!dirty||!ready||saving,{className:'io-primary'}),button(t('cancel'),()=>{if(saving||!ready)return;setDraft(merged(layout));base.current=raw;setDirty(false);setMessage('');},!dirty),button(t('reset'),()=>{if(ready&&!saving&&window.confirm(t('resetAsk'))){setDraft(merged(defaults()));setDirty(true);setMessage('');}})),
          h('div',{className:'io-status',role:'status','aria-live':'polite'},message||failure||t(dirty?'dirty':'ready')),dirty?h('p',{className:'io-note'},t('draftLost')):null,
          ...draft.groups.map((g,gi)=>h('section',{className:'io-group',key:g.id},h('div',{className:'io-head'},h('span',{className:'io-group-index','aria-hidden':true},String(gi+1).padStart(2,'0')),h('input',{value:g.name,disabled:saving||!ready||!form.getSnapshot().writable,maxLength:60,'aria-label':t('name')+': '+g.name,onChange:e=>{const name=e.target.value;change(v=>{v.groups.find(x=>x.id===g.id).name=name;});}}),h('span',{className:'io-count'},g.items.length),button('↑',()=>groupShift(g.id,-1),gi===0,{'aria-label':t('up')+': '+g.name}),button('↓',()=>groupShift(g.id,1),gi===draft.groups.length-1,{'aria-label':t('down')+': '+g.name}),button(t('remove'),()=>{if(window.confirm(t('deleteAsk')))change(v=>{v.groups.find(x=>x.id==='unassigned').items.push(...v.groups.find(x=>x.id===g.id).items);v.groups=v.groups.filter(x=>x.id!==g.id);});},g.id==='unassigned',{'aria-label':t('remove')+': '+g.name,title:t('remove')})),
            h('div',{className:'io-body'},g.items.length?g.items.map((id,i)=>h('div',{className:'io-row',key:id},h('span',{className:'io-name'},live.get(id)?.label||id,live.has(id)?null:h('small',{className:'io-id'},t('unavailable'))),button('↑',()=>change(v=>move(v,id,g.id,g.items[i-1])),i===0,{'aria-label':t('up')+': '+(live.get(id)?.label||id)}),button('↓',()=>change(v=>move(v,id,g.id,g.items[i+2])),i===g.items.length-1,{'aria-label':t('down')+': '+(live.get(id)?.label||id)}),h('select',{value:g.id,disabled:saving||!ready||!form.getSnapshot().writable,'aria-label':t('move')+': '+(live.get(id)?.label||id),onChange:e=>{const to=e.target.value;change(v=>move(v,id,to));}},...draft.groups.map(x=>h('option',{key:x.id,value:x.id},x.name))))):h('p',{className:'io-empty'},t('empty'))))));
      }
      ctx.slots.inject('settings.section',()=>ctx.slots.register({name:'settings.section',id:'integration-organizer',order:110,label:()=>t('title')},Page));
    }};
  }
});
