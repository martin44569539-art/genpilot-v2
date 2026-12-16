import { Button } from "@genpilot/ui";
import { LIBRARY_KIND_OPTIONS, LIBRARY_STATUS_OPTIONS } from "@/features/library/library-options";

export type LibrarySearchValues = {
  query: string;
  kind: string;
  status: string;
};

/** GET form for search, kind and status filters of the library. */
export function LibraryToolbar({ values }: { values: LibrarySearchValues }) {
  return (
    <form className="toolbar" method="get" action="/biblioteca" role="search">
      <div className="toolbar__field toolbar__field--grow">
        <label className="gp-label" htmlFor="library-search">
          Buscar
        </label>
        <input
          id="library-search"
          className="gp-input"
          type="search"
          name="q"
          defaultValue={values.query}
          placeholder="Nombre, identificador o descripción"
        />
      </div>
      <div className="toolbar__field">
        <label className="gp-label" htmlFor="library-kind-filter">
          Tipo
        </label>
        <select
          id="library-kind-filter"
          className="gp-input"
          name="kind"
          defaultValue={values.kind}
        >
          <option value="">Todos</option>
          {LIBRARY_KIND_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="toolbar__field">
        <label className="gp-label" htmlFor="library-status-filter">
          Estado
        </label>
        <select
          id="library-status-filter"
          className="gp-input"
          name="status"
          defaultValue={values.status}
        >
          <option value="">Todos</option>
          {LIBRARY_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="toolbar__actions">
        <Button type="submit" variant="secondary">
          Filtrar
        </Button>
      </div>
    </form>
  );
}
