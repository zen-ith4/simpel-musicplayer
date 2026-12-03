Host.restore && Host.restore().then(ls => {ls.filter(l => l.all.length).forEach(addSrc); afterSources(); render()});
syncTg(); applyCard();
refreshRecents();
Host.allCovers().then(c => covers = c).catch(() => {});
render();
