%{
  configs: [
    %{
      name: "default",
      strict: true,
      checks: %{enabled: [{Credo.Check.Readability.NestedFunctionCalls, []}]}
    }
  ]
}
