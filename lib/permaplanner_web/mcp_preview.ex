defmodule PermaplannerWeb.MCPPreview do
  @moduledoc false
  use Plug.Router

  import Phoenix.Controller, only: [html: 2, redirect: 2]
  alias PermaplannerWeb.OAuthHTML

  @user %{email: "gardener@example.com"}
  @client %{name: "ChatGPT"}
  @connection %{id: "preview", client_id: "chatgpt", inserted_at: ~D[2026-01-15]}
  @base_path "/dev/mcp"

  plug Plug.Static,
    at: "/",
    from: Path.expand("../../public", __DIR__),
    only: ~w(mcp-connect.css fonts icons favicon.ico)

  plug :match
  plug :dispatch

  get("/", do: page(conn, @user, @client, []))
  get("/oauth/authorize", do: page(conn, @user, @client, []))
  get("/signed-out", do: page(conn, nil, @client, []))
  get("/oauth/connections", do: page(conn, @user, nil, [@connection]))
  get("/empty", do: page(conn, @user, nil, []))

  get("/login", do: redirect(conn, to: @base_path))

  post "/oauth/authorize" do
    destination = if conn.params["decision"] == "allow", do: "/oauth/connections", else: "/empty"
    redirect(conn, to: @base_path <> destination)
  end

  post "/oauth/connections/revoke" do
    params = Map.take(conn.query_params, ["client_id"])
    redirect(conn, to: OAuthHTML.request_path(@base_path <> "/empty", params))
  end

  match _ do
    send_resp(conn, 404, "Unknown preview")
  end

  defp page(conn, user, client, connections) do
    assigns = %{
      base_path: @base_path,
      user: user,
      client: client,
      connections: connections,
      return_to: @base_path,
      params:
        if(client,
          do: %{"client_id" => "chatgpt"},
          else: Map.take(conn.query_params, ["client_id"])
        )
    }

    html(conn, OAuthHTML.render(assigns))
  end
end
