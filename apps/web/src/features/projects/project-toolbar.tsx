import { Button } from "@genpilot/ui";
import { PROJECT_STATUS_OPTIONS } from "@/features/projects/project-labels";

export type ProjectSearchValues = {
  query: string;
  status: string;
};

/** GET form for search and status filter. Works without JavaScript. */
export function ProjectToolbar({ values }: { values: ProjectSearchValues }) {
  return (
    <form className="toolbar" method="get" action="/proyectos" role="search">
      <div className="toolbar__field toolbar__field--grow">
        <label className="gp-label" htmlFor="project-search">
          Buscar
        </label>
        <input
          id="project-search"
          className="gp-input"
          type="search"
          name="q"
          defaultValue={values.query}
          placeholder="Nombre, identificador o descripción"
        />
      </div>
      <div className="toolbar__field">
        <label className="gp-label" htmlFor="project-status-filter">
          Estado
        </label>
        <select
          id="project-status-filter"
          className="gp-input"
          name="status"
          defaultValue={values.status}
        >
          <option value="">Todos</option>
          {PROJECT_STATUS_OPTIONS.map((option) => (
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
