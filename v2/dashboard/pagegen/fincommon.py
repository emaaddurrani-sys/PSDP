# Shared markup helpers for the finance module pages (exec'd by each part file inside make_pages.py).
def panel(pid, title, sub, inner, right=''):
    return f'''<section class="fin-panel" id="{pid}" data-purpose="{pid}">
<header><div><h2>{title}</h2><p>{sub}</p></div><div class="flex items-center gap-2 flex-wrap">{right}</div></header>
{inner}
</section>'''

FILTERS = '<section class="fin-panel" id="filters" aria-label="Filters"></section>'
