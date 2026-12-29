defmodule Permaplanner.Repo.Migrations.AddCustomPlantProfiles do
  use Ecto.Migration

  import Ecto.Query

  def up do
    from(g in "gardens",
      where: g.file_version == 12,
      update: [
        set: [document: fragment("? || '{\"version\":13}'::jsonb", g.document), file_version: 13]
      ]
    )
    |> repo().update_all([], prefix: prefix())
  end

  def down do
    raise "Version 12 cannot represent custom plant profiles"
  end
end
