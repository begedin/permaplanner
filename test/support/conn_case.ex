defmodule PermaplannerWeb.ConnCase do
  use ExUnit.CaseTemplate
  alias Permaplanner.Accounts

  using do
    quote do
      import Plug.Conn
      import Phoenix.ConnTest
      import PermaplannerWeb.ConnCase, only: [registered_user!: 1, totp_code: 1]

      alias PermaplannerWeb.Router.Helpers, as: Routes

      @endpoint PermaplannerWeb.Endpoint
    end
  end

  setup tags do
    Permaplanner.DataCase.setup_sandbox(tags)
    {:ok, conn: Phoenix.ConnTest.build_conn()}
  end

  def registered_user!(email) do
    {:ok, user} = Accounts.register_user(%{email: email, password: "valid_password_12"})
    {:ok, totp} = Accounts.totp_setup_for_user(user)
    {:ok, user, _} = Accounts.confirm_totp_registration(user, totp_code(totp.secret))
    user
  end

  def totp_code(secret) do
    secret |> Base.decode32!(padding: false) |> NimbleTOTP.verification_code()
  end
end
