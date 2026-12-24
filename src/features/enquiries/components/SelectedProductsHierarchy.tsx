import React from 'react';
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, Search } from 'lucide-react';

type ProductNode = {
  name: string;
  fullPath: string;
  depth: number;
  selectedEntries: string[];
  children: Map<string, ProductNode>;
};

function splitPath(path: string) {
  const normalized = path.trim();
  const parts = normalized
    .split(/\s*(?:›|>|\/)\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length ? parts : [normalized];
}

function buildTree(entries: string[]) {
  const root: ProductNode = {
    name: 'Selected products',
    fullPath: '',
    depth: -1,
    selectedEntries: [],
    children: new Map(),
  };

  entries.forEach((entry) => {
    if (typeof entry !== 'string' || !entry.trim()) return;
    const original = entry.trim();
    const parts = splitPath(original);
    let node = root;
    parts.forEach((part, index) => {
      let child = node.children.get(part);
      if (!child) {
        const parentPath = node.fullPath ? `${node.fullPath} › ` : '';
        child = {
          name: part,
          fullPath: `${parentPath}${part}`,
          depth: index,
          selectedEntries: [],
          children: new Map(),
        };
        node.children.set(part, child);
      }
      node = child;
    });
    node.selectedEntries.push(original);
  });

  return root;
}

function matchesSearch(node: ProductNode, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  if (
    node.name.toLowerCase().includes(normalized) ||
    node.fullPath.toLowerCase().includes(normalized)
  )
    return true;
  return node.selectedEntries.some((entry) => entry.toLowerCase().includes(normalized));
}

function hasMatchingDescendant(node: ProductNode, query: string): boolean {
  if (!query.trim()) return true;
  for (const child of node.children.values()) {
    if (matchesSearch(child, query) || hasMatchingDescendant(child, query)) return true;
  }
  return false;
}

export default function SelectedProductsHierarchy({ entries }: { entries: string[] }) {
  const tree = React.useMemo(() => buildTree(entries), [entries]);
  const [query, setQuery] = React.useState('');
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set());

  const allExpandablePaths = React.useMemo(() => {
    const paths = new Set<string>();
    const visit = (node: ProductNode) => {
      if (node.children.size) paths.add(node.fullPath);
      node.children.forEach(visit);
    };
    visit(tree);
    return paths;
  }, [tree]);

  const toggle = (path: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const expandAll = () => setExpanded(new Set(allExpandablePaths));
  const collapseAll = () => setExpanded(new Set());

  React.useEffect(() => {
    if (query.trim()) setExpanded(new Set(allExpandablePaths));
  }, [query, allExpandablePaths]);

  return (
    <section className="enquiry-products">
      <div className="enquiry-products__header">
        <div>
          <p className="enquiry-section-kicker">Submitted selection</p>
          <h2>Selected Products</h2>
          <p>
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'} submitted
          </p>
        </div>
        <div className="enquiry-products__actions">
          <button type="button" onClick={expandAll}>
            <ChevronsUpDown size={15} /> Expand all
          </button>
          <button type="button" onClick={collapseAll}>
            <ChevronsDownUp size={15} /> Collapse all
          </button>
        </div>
      </div>

      <label className="enquiry-product-search">
        <Search size={17} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search every submitted product entry..."
          aria-label="Search selected products"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Clear product search">
            Clear
          </button>
        )}
      </label>

      <div className="enquiry-product-tree">
        {entries.length === 0 ? (
          <div className="enquiry-empty-inline">No selected products were submitted.</div>
        ) : (
          Array.from(tree.children.values()).map((node) => (
            <ProductTreeNode
              key={node.fullPath}
              node={node}
              expanded={expanded}
              toggle={toggle}
              query={query}
            />
          ))
        )}
      </div>
    </section>
  );
}

function ProductTreeNode({
  node,
  expanded,
  toggle,
  query,
}: {
  node: ProductNode;
  expanded: Set<string>;
  toggle: (path: string) => void;
  query: string;
}) {
  if (query.trim() && !matchesSearch(node, query) && !hasMatchingDescendant(node, query))
    return null;
  const isExpanded = expanded.has(node.fullPath) || Boolean(query.trim());
  const children = Array.from(node.children.values());

  return (
    <div
      className="enquiry-product-node"
      style={{ '--product-depth': node.depth } as React.CSSProperties}
    >
      <div className={`enquiry-product-row enquiry-product-row--depth-${node.depth}`}>
        {children.length ? (
          <button
            type="button"
            className="enquiry-product-toggle"
            onClick={() => toggle(node.fullPath)}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.name}`}
          >
            {isExpanded ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
          </button>
        ) : (
          <span className="enquiry-product-leaf-marker" />
        )}
        <div className="enquiry-product-name">
          <span>{node.name}</span>
          {node.selectedEntries.length > 0 && (
            <small>
              {node.selectedEntries.length} selected{' '}
              {node.selectedEntries.length === 1 ? 'entry' : 'entries'}
            </small>
          )}
        </div>
        {node.depth >= 2 && <span className="enquiry-product-type">Product/brand</span>}
        {node.depth === 0 && <span className="enquiry-product-type">Category</span>}
        {node.depth === 1 && <span className="enquiry-product-type">Subcategory</span>}
      </div>

      {node.selectedEntries.length > 0 && (
        <div className="enquiry-original-entries">
          {node.selectedEntries.map((entry, index) => (
            <details key={`${entry}-${index}`}>
              <summary>
                <span>{entry}</span>
                <span>View complete path</span>
              </summary>
              <code>{entry}</code>
            </details>
          ))}
        </div>
      )}

      {isExpanded && children.length > 0 && (
        <div className="enquiry-product-children">
          {children.map((child) => (
            <ProductTreeNode
              key={child.fullPath}
              node={child}
              expanded={expanded}
              toggle={toggle}
              query={query}
            />
          ))}
        </div>
      )}
    </div>
  );
}
