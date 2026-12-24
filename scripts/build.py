# countdown.html -> app.html (arayüz ve mesajlaşma kodu aynen korunur)
import re
s=open('scripts/countdown.html',encoding='utf-8').read()
a=s.index('<section id="page-countdown"'); b=s.index('<section id="page-msn"'); c=s.index('<section id="page-hub"'); d=s.index('<div id="confirm-modal"')
hub_end=s.rindex('</div>',c,d)   # viewport kapanışı
head,msn,tail=s[:a],s[b:c],s[hub_end:]
tail=tail.replace('<script src="/mines/mines-tab.js" defer></script>','<script src="/calls.js"></script>')
page=head+msn+tail
js=s[s.rindex('<script>'):]
used=set(re.findall(r"getElementById\('([^']+)'\)",js)); have=set(re.findall(r'\bid="([^"]+)"',page))
stubs=''.join(f'<div id="{i}"><span></span></div>' for i in sorted(used-have))
page=page.replace('<div id="a4-viewport">',f'<div id="envelope-rain" class="envelope-rain" aria-hidden="true"></div>\n<div hidden>{stubs}</div>\n<div id="a4-viewport">',1)
page=page.replace('</style>','#envelope-rain{position:fixed!important;inset:0;pointer-events:none;z-index:60;overflow:hidden}\n</style>',1)
i=page.rindex('})();\n</script>')
page=page[:i]+"window.bzRefresh=function(){if(!state.editingId)refreshFromServer()};\ninitMsn();\n"+page[i:]
open('app.html','w',encoding='utf-8').write(page)
