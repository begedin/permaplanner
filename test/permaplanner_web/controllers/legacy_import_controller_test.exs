defmodule PermaplannerWeb.LegacyImportControllerTest do
  use PermaplannerWeb.ConnCase, async: true

  alias Permaplanner.Accounts
  alias Permaplanner.Gardens

  setup %{conn: conn} do
    user = registered_user!()
    token = Accounts.generate_user_session_token(user)

    %{conn: init_test_session(conn, %{"user_token" => token}), user: user}
  end

  test "imports a current document with the default name", %{conn: conn} do
    document = Map.put(Gardens.default_document(), "syncRevision", 3)
    conn = post(conn, "/api/legacy-import/local", %{"document" => document})

    assert %{"garden" => %{"name" => "Imported garden", "document" => ^document}} =
             json_response(conn, 201)
  end

  test "rejects an import without a document", %{conn: conn, user: user} do
    conn = post(conn, "/api/legacy-import/local", %{})
    assert %{"error" => "invalid_document"} = json_response(conn, 422)
    assert Gardens.list_gardens(user) == []
  end

  test "rejects an imported background above the image size limit", %{conn: conn, user: user} do
    image = "data:image/png;base64," <> Base.encode64(:binary.copy(<<0>>, 3_000_001))
    document = Map.put(Gardens.default_document(), "backgroundImage", image)
    conn = post(conn, "/api/legacy-import/local", %{"document" => document})
    assert %{"error" => "image_too_large"} = json_response(conn, 413)
    assert Gardens.list_gardens(user) == []
  end

  test "rejects future document version", %{conn: conn} do
    document = Map.put(Gardens.default_document(), "version", 999)

    conn = post(conn, "/api/legacy-import/local", %{"document" => document})

    assert %{"error" => "invalid_version"} = json_response(conn, 422)
  end

  test "rejects unconverted split files", %{conn: conn} do
    document = Map.put(Gardens.default_document(), "guildLocations", [])
    conn = post(conn, "/api/legacy-import/local", %{"document" => document})
    assert %{"error" => "invalid_document"} = json_response(conn, 422)
  end

  test "rejects malformed import rows", %{conn: conn} do
    document = Map.put(Gardens.default_document(), "plants", [nil])
    conn = post(conn, "/api/legacy-import/local", %{"document" => document})
    assert %{"error" => "invalid_document"} = json_response(conn, 422)
  end

  defp registered_user! do
    {:ok, user} =
      Accounts.register_user(%{email: "import@example.com", password: "valid_password_12"})

    {:ok, totp} = Accounts.totp_setup_for_user(user)
    code = NimbleTOTP.verification_code(Base.decode32!(totp.secret, padding: false))
    {:ok, user, _} = Accounts.confirm_totp_registration(user, code)
    user
  end
end
