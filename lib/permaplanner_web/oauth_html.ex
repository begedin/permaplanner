defmodule PermaplannerWeb.OAuthHTML do
  use PermaplannerWeb, :html

  def request_path(path, params) when map_size(params) == 0, do: path
  def request_path(path, params), do: path <> "?" <> Plug.Conn.Query.encode(params)

  def render(assigns), do: assigns |> page() |> Phoenix.HTML.Safe.to_iodata()

  def page(%{base_path: base_path, params: params, client: client} = assigns) do
    return_location =
      cond do
        client ->
          %{
            path: request_path(base_path <> "/oauth/connections", params),
            label: "Manage connections"
          }

        params != %{} ->
          %{
            path: request_path(base_path <> "/oauth/authorize", params),
            label: "Back to connection request"
          }

        true ->
          %{path: "/", label: "Back to Permaplanner"}
      end

    assigns = Map.put(assigns, :return_location, return_location)

    ~H"""
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Connections · Permaplanner</title>
        <link rel="icon" href={@base_path <> "/icons/sprout.svg"} type="image/svg+xml" />
        <link rel="stylesheet" href={@base_path <> "/mcp-connect.css"} />
      </head>
      <body>
        <main>
          <div class="brand">
            <img src={@base_path <> "/icons/sprout.svg"} alt="" width="34" height="34" />Permaplanner
          </div>
          <article>
            <%= cond do %>
              <% is_nil(@user) -> %>
                <h1>
                  {if @client,
                    do: "Sign in to connect #{@client.name}",
                    else: "Sign in to manage connections"}
                </h1>
                <p>
                  Sign in to Permaplanner in a new tab and complete two-factor authentication. Then return to this tab to continue.
                </p>
                <div class="actions">
                  <a
                    class="button primary"
                    href={@base_path <> "/login"}
                    target="_blank"
                    rel="noopener"
                  >Sign in</a>
                  <a href={@return_to}>I've signed in — continue</a>
                </div>
              <% @client -> %>
                <h1>Connect {@client.name}?</h1>
                <section class="permissions">
                  <h2>Read-only access</h2>
                  <ul>
                    <li>Read all your saved gardens, guilds, plants, observations, and layouts.</li>
                    <li>Search the plant catalog.</li>
                  </ul>
                  <p>This app cannot change your gardens.</p>
                </section>
                <form class="actions" action={@base_path <> "/oauth/authorize"} method="post">
                  <input type="hidden" name="_csrf_token" value={get_csrf_token()} />
                  <input :for={{key, value} <- @params} type="hidden" name={key} value={value} />
                  <button class="primary" name="decision" value="allow">Allow read access</button>
                  <button name="decision" value="deny">Cancel</button>
                </form>
              <% true -> %>
                <h1>Connected apps</h1>
                <%= if @connections == [] do %>
                  <p>No active connections.</p>
                <% else %>
                  <p>These apps can read your saved gardens.</p>
                  <ul class="connections">
                    <li :for={connection <- @connections}>
                      <div>
                        <strong>{connection.client_id}</strong>
                        <small>Connected {Calendar.strftime(connection.inserted_at, "%Y-%m-%d")}</small>
                      </div>
                      <form
                        action={request_path(@base_path <> "/oauth/connections/revoke", @params)}
                        method="post"
                      >
                        <input type="hidden" name="_csrf_token" value={get_csrf_token()} />
                        <input type="hidden" name="connection_id" value={connection.id} />
                        <button>Revoke access</button>
                      </form>
                    </li>
                  </ul>
                <% end %>
            <% end %>
            <footer>
              <span :if={@user}>Signed in as <strong>{@user.email}</strong></span>
              <a href={@return_location.path}>{@return_location.label}</a>
            </footer>
          </article>
        </main>
      </body>
    </html>
    """
  end
end
