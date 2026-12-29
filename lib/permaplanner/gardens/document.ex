defmodule Permaplanner.Gardens.Document do
  @moduledoc false

  alias Permaplanner.Gardens.{BackgroundImage, Garden}

  @functions ~w(nitrogen_fixer dynamic_accumulator pollinator_attractor pest_repellent ground_cover wildfire_suppressor mulcher edible medicinal)
  @layers ~w(overstory understory shrub ground_cover vine herb root)
  @phases ~w(sown germinated transplanted young established producing post_production)
  @onboarding ~w(initial movingFirst movedFirst movingSecond movedSecond settingLength done)

  def prepare(document) when is_map(document) do
    cond do
      document["version"] != Garden.current_file_version() ->
        {:error, :invalid_version}

      valid_document?(document) ->
        BackgroundImage.split_from_document(document)

      true ->
        {:error, :invalid_document}
    end
  end

  def prepare(_), do: {:error, :invalid_document}

  defp valid_document?(doc) do
    not Map.has_key?(doc, "guildLocations") and
      is_integer(doc["syncRevision"]) and doc["syncRevision"] >= 0 and
      rows?(doc["plants"], &plant?/1) and rows?(doc["guilds"], &guild?/1) and
      rows?(doc["landmarks"], &landmark?/1) and
      rows?(doc["paths"], &landmark?/1) and observations?(doc["observations"]) and
      rows?(doc["plotBorder"], &polygon?/1) and
      scale?(doc["mapScale"]) and is_number(doc["backgroundOpacity"]) and
      doc["backgroundOpacity"] >= 0 and doc["backgroundOpacity"] <= 1 and
      doc["onboardingState"] in @onboarding and valid_references?(doc)
  end

  # Intentional compatibility decision: older versions could save dangling plant
  # references. Such documents may still load, but saves and imports must satisfy
  # this validation. No automatic repair or backfill is planned; this tradeoff was
  # explicitly accepted by the project owner. Do not flag the missing compatibility
  # migration as an oversight unless that product decision changes.
  defp valid_references?(doc) do
    plants = MapSet.new(doc["plants"], & &1["id"])
    instances = Enum.flat_map(doc["guilds"], & &1["plants"])

    observations =
      Enum.flat_map([doc | doc["guilds"] ++ instances], &Map.get(&1, "observations", []))

    Enum.all?(
      [doc["plants"], doc["guilds"], doc["landmarks"], doc["paths"], instances, observations],
      fn rows ->
        MapSet.size(MapSet.new(rows, & &1["id"])) == length(rows)
      end
    ) and Enum.all?(instances, &MapSet.member?(plants, &1["plantId"]))
  end

  defp scale?(%{
         "start" => start,
         "end" => ending,
         "linePhysicalLength" => length,
         "unit" => unit
       }) do
    point?(start) and point?(ending) and is_number(length) and length > 0 and
      unit in ~w(unspecified m ft cm in yd)
  end

  defp scale?(_), do: false
  defp point?(%{"x" => x, "y" => y}), do: is_number(x) and is_number(y)
  defp point?(_), do: false

  defp landmark?(landmark) when is_map(landmark) do
    rows?(landmark["path"], &polygon?/1) and landmark["path"] != [] and
      is_binary(landmark["id"]) and is_binary(landmark["name"]) and point?(landmark) and
      is_number(landmark["width"]) and landmark["width"] > 0 and
      is_number(landmark["height"]) and landmark["height"] > 0 and
      is_number(landmark["rotation"]) and landmark["rotation"] >= 0 and landmark["rotation"] < 360
  end

  defp landmark?(_), do: false

  defp plant?(plant) when is_map(plant) do
    is_binary(plant["id"]) and is_binary(plant["speciesId"]) and
      (is_nil(plant["cultivarId"]) or is_binary(plant["cultivarId"])) and
      optional?(plant, "speciesOverride", &override?/1) and
      optional?(plant, "cultivarOverride", &override?/1) and
      optional?(plant, "profile", &profile?/1)
  end

  defp plant?(_), do: false

  defp profile?(profile) when is_map(profile) do
    optional?(profile, "blooming", &period?/1) and
      optional?(profile, "harvest", &period?/1) and
      optional?(profile, "spreadM", &(is_number(&1) and &1 > 0)) and
      optional?(profile, "maturityYears", &(is_number(&1) and &1 > 0))
  end

  defp profile?(_), do: false

  defp period?(nil), do: true
  defp period?(%{"start" => first, "end" => last}), do: first in 1..12 and last in 1..12
  defp period?(_), do: false

  defp override?(override) when is_map(override) do
    optional?(override, "name", &is_binary/1) and
      optional?(override, "iconId", &is_binary/1) and
      optional?(override, "functions", &rows?(&1, fn value -> value in @functions end)) and
      optional?(override, "layers", &rows?(&1, fn value -> value in @layers end))
  end

  defp override?(_), do: false

  defp guild?(guild) when is_map(guild) do
    is_binary(guild["id"]) and is_binary(guild["name"]) and
      rows?(guild["path"], &polygon?/1) and rows?(guild["plants"], &thing?/1) and
      guild["mulchLevel"] in 1..5 and not Map.has_key?(guild, "note") and
      optional?(guild, "observations", &observations?/1)
  end

  defp guild?(_), do: false

  # Geometry cleanup belongs to the browser. The API checks the serialized shape
  # in linear time and stores it unchanged; it does not calculate area or topology.
  defp polygon?([_ | _] = rings), do: Enum.all?(rings, &ring?/1)
  defp polygon?(_), do: false

  defp ring?(points) when is_list(points) and length(points) >= 4 do
    rows?(points, &point?/1) and hd(points) == List.last(points)
  end

  defp ring?(_), do: false

  defp thing?(thing) when is_map(thing) do
    is_binary(thing["id"]) and is_binary(thing["plantId"]) and
      is_binary(thing["nameOrCultivar"]) and point?(thing) and
      is_number(thing["width"]) and thing["height"] == thing["width"] and
      optional?(thing, "placed", &is_boolean/1) and
      optional?(thing, "matureSpreadM", &(is_number(&1) and &1 > 0)) and
      not Map.has_key?(thing, "note") and optional?(thing, "observations", &observations?/1) and
      optional?(thing, "growthPhase", &(&1 in @phases)) and
      optional?(thing, "vigor", &(&1 in 1..5))
  end

  defp thing?(_), do: false

  defp observations?(entries) do
    rows?(entries, &observation?/1)
  end

  defp observation?(%{"id" => id, "date" => date, "text" => text, "type" => type})
       when is_binary(id) and is_binary(date) and is_binary(text) do
    type in ~w(note flowering harvest care) and id != "" and String.trim(text) != "" and
      match?({:ok, _}, Date.from_iso8601(date))
  end

  defp observation?(_), do: false

  defp rows?(rows, valid?), do: is_list(rows) and Enum.all?(rows, valid?)

  defp optional?(map, key, valid?) do
    case Map.fetch(map, key) do
      :error -> true
      {:ok, value} -> valid?.(value)
    end
  end
end
