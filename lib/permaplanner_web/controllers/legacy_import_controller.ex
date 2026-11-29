defmodule PermaplannerWeb.LegacyImportController do
  use PermaplannerWeb, :controller

  alias Permaplanner.Gardens

  def local(conn, params) do
    attrs = %{
      "name" => params["name"] || "Imported garden",
      "document" => params["document"]
    }

    case Gardens.create_garden(conn.assigns.current_user, attrs) do
      {:ok, garden} ->
        conn |> put_status(:created) |> json(%{garden: Gardens.garden_json(garden)})

      {:error, :invalid_version} ->
        conn |> put_status(:unprocessable_entity) |> json(%{error: "invalid_version"})

      {:error, :invalid_document} ->
        conn |> put_status(:unprocessable_entity) |> json(%{error: "invalid_document"})

      {:error, :image_too_large} ->
        conn |> put_status(:request_entity_too_large) |> json(%{error: "image_too_large"})

      {:error, _} ->
        conn |> put_status(:unprocessable_entity) |> json(%{error: "import_failed"})
    end
  end
end
