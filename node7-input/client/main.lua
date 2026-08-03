local inputPromise = nil
local registeredCategories = {}
local categoryPresets = {}

local function notify(message, notifyType)
    TriggerEvent('node7-core:client:Notify', tostring(message), notifyType or 'inform', 3500)
end

local function copyTable(value, seen)
    if type(value) ~= 'table' then return value end

    seen = seen or {}
    if seen[value] then return seen[value] end

    local result = {}
    seen[value] = result

    for key, item in pairs(value) do
        result[copyTable(key, seen)] = copyTable(item, seen)
    end

    return result
end

local function setStyle()
    SendNUIMessage({
        action = 'SET_STYLE',
        data = Config.Style or 'book'
    })
end

local function normalizeCategory(id, data)
    if type(id) == 'table' then
        data = id
        id = data.id or data.name or data.value
    end

    if not id or id == '' then return nil end

    data = data or {}
    return {
        id = tostring(id),
        label = data.label or data.text or data.title or tostring(id),
        description = data.description or data.desc or data.help,
        order = tonumber(data.order) or 100,
        default = data.default == true,
        image = data.image or data.icon,
    }
end

local function normalizeCategories(categories)
    local normalized = {}

    if type(categories) ~= 'table' then return normalized end

    for _, category in pairs(categories) do
        local item = normalizeCategory(category)
        if item then normalized[#normalized + 1] = item end
    end

    table.sort(normalized, function(a, b)
        if a.order == b.order then return a.label < b.label end
        return a.order < b.order
    end)

    return normalized
end

local function RegisterCategory(id, data)
    local category = normalizeCategory(id, data)
    if not category then return false end

    registeredCategories[category.id] = category
    return true
end

local function RegisterCategories(categories)
    if type(categories) ~= 'table' then return false end

    for _, category in pairs(categories) do
        if type(category) == 'table' then
            RegisterCategory(category)
        end
    end

    return true
end

local function ClearCategories()
    registeredCategories = {}
    return true
end

local function GetCategories()
    local list = {}

    for _, category in pairs(registeredCategories) do
        list[#list + 1] = copyTable(category)
    end

    table.sort(list, function(a, b)
        if a.order == b.order then return a.label < b.label end
        return a.order < b.order
    end)

    return list
end

local function RegisterCategoryPreset(name, categories)
    if type(name) ~= 'string' or name == '' or type(categories) ~= 'table' then return false end

    local normalized = normalizeCategories(categories)
    if #normalized == 0 then return false end

    categoryPresets[string.lower(name)] = normalized
    return true
end

local function GetCategoryPreset(name)
    if type(name) ~= 'string' then return nil end
    local preset = categoryPresets[string.lower(name)]
    return preset and copyTable(preset) or nil
end

local function GetCategoryPresets()
    return copyTable(categoryPresets)
end

local function hasDeclaredCategories(data)
    return type(data.categories) == 'table'
        or type(data.categoryList) == 'table'
        or type(data.tabs) == 'table'
end

local function applyCategories(data)
    if hasDeclaredCategories(data) then return data end

    local presetName = data.categoryPreset or data.category_preset or data.preset
    if type(presetName) == 'string' then
        local preset = GetCategoryPreset(presetName)
        if preset and #preset > 0 then
            data.categories = preset
            return data
        end
    end

    local categories = GetCategories()
    if #categories > 0 then
        data.categories = categories
    end

    return data
end

local function buildImageConfig(data)
    local defaults = Config.Images or {}
    local override = type(data.imageConfig) == 'table' and data.imageConfig or {}

    local enabled = override.enabled
    if enabled == nil then enabled = override.Enabled end
    if enabled == nil then enabled = defaults.Enabled ~= false end

    return {
        enabled = enabled == true,
        resource = override.resource or override.Resource or defaults.Resource or 'node7-inventory',
        path = override.path or override.Path or defaults.Path or 'html/images',
        extension = override.extension or override.Extension or defaults.Extension or 'png',
    }
end

local function prepareInputData(data)
    local prepared = copyTable(data)
    applyCategories(prepared)

    if prepared.requireCategoryReview == nil then
        prepared.requireCategoryReview = Config.RequireCategoryReview ~= false
    end

    if prepared.showPageNavigation == nil then
        prepared.showPageNavigation = Config.ShowPageNavigation ~= false
    end

    prepared.imageConfig = buildImageConfig(prepared)
    return prepared
end

for presetName, categories in pairs(Config.CategoryPresets or {}) do
    RegisterCategoryPreset(presetName, categories)
end

AddEventHandler('onResourceStart', function(resourceName)
    if GetCurrentResourceName() ~= resourceName then return end
    Wait(250)
    setStyle()
end)

AddEventHandler('onResourceStop', function(resourceName)
    if GetCurrentResourceName() ~= resourceName then return end
    SetNuiFocus(false, false)

    if inputPromise then
        inputPromise:resolve(nil)
        inputPromise = nil
    end
end)

RegisterNetEvent('node7-core:client:OnPlayerLoaded', function()
    setStyle()
end)

RegisterNetEvent('Node7:Client:OnPlayerLoaded', function()
    setStyle()
end)

RegisterNUICallback('buttonSubmit', function(data, cb)
    if Config.Sound and Config.Sound.Enabled ~= false then
        PlaySoundFrontend(Config.Sound.Name or 'SELECT', Config.Sound.Set or 'RDRO_Character_Creator_Sounds', true, 0)
    end

    SetNuiFocus(false, false)

    if inputPromise then
        inputPromise:resolve(data and data.data or {})
        inputPromise = nil
    end

    if cb then cb('ok') end
end)

RegisterNUICallback('closeMenu', function(_, cb)
    SetNuiFocus(false, false)

    if inputPromise then
        inputPromise:resolve(nil)
        inputPromise = nil
    end

    if cb then cb('ok') end
end)

local function ShowInput(data)
    if type(data) ~= 'table' or type(data.inputs) ~= 'table' then return nil end
    if inputPromise then return nil end

    local prepared = prepareInputData(data)
    inputPromise = promise.new()

    SetNuiFocus(true, true)
    SendNUIMessage({
        action = 'OPEN_MENU',
        data = prepared
    })

    return Citizen.Await(inputPromise)
end

RegisterNetEvent('node7-input:client:close', function()
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'CLOSE_MENU' })

    if inputPromise then
        inputPromise:resolve(nil)
        inputPromise = nil
    end
end)

RegisterNetEvent('node7-input:client:testInput', function()
    CreateThread(function()
        local result = ShowInput({
            header = 'Employment Application',
            submitText = 'Submit Application',
            categoryPreset = 'application',
            inputs = {
                {
                    category = 'identity',
                    type = 'text',
                    text = 'Character name',
                    name = 'character_name',
                    isRequired = true,
                    default = 'Arthur Morgan',
                    maxLength = 32,
                    description = 'Use a realistic Red Dead style name.'
                },
                {
                    category = 'identity',
                    type = 'number',
                    text = 'Age',
                    name = 'age',
                    isRequired = true,
                    default = 36,
                    min = 18,
                    max = 80
                },
                {
                    category = 'background',
                    type = 'textarea',
                    text = 'Background',
                    name = 'background',
                    isRequired = true,
                    maxLength = 180
                },
                {
                    category = 'experience',
                    type = 'list',
                    text = 'Experience level',
                    name = 'experience',
                    options = {
                        { value = 'none', text = 'No experience' },
                        { value = 'some', text = 'Some experience' },
                        { value = 'advanced', text = 'Highly experienced' }
                    }
                },
                {
                    category = 'availability',
                    type = 'checkbox',
                    text = 'Available periods',
                    name = 'availability',
                    options = {
                        { value = 'morning', text = 'Morning' },
                        { value = 'evening', text = 'Evening' },
                        { value = 'night', text = 'Night' }
                    }
                },
                {
                    category = 'references',
                    type = 'text',
                    text = 'Reference name',
                    name = 'reference_name',
                    maxLength = 32
                },
                {
                    category = 'confirmation',
                    type = 'checkbox',
                    text = 'Confirmation',
                    name = 'confirmation',
                    isRequired = true,
                    options = {
                        { value = 'confirmed', text = 'The information above is accurate.' }
                    }
                }
            }
        })

        if result then
            notify('Input test submitted.', 'success')
            print('[node7-input] Test input submitted.')
        else
            notify('Input test cancelled.', 'error')
        end
    end)
end)

exports('ShowInput', ShowInput)
exports('showInput', ShowInput)
exports('OpenInput', ShowInput)
exports('openInput', ShowInput)

exports('RegisterCategory', RegisterCategory)
exports('registerCategory', RegisterCategory)
exports('RegisterCategories', RegisterCategories)
exports('registerCategories', RegisterCategories)
exports('ClearCategories', ClearCategories)
exports('clearCategories', ClearCategories)
exports('GetCategories', GetCategories)
exports('getCategories', GetCategories)

exports('RegisterCategoryPreset', RegisterCategoryPreset)
exports('registerCategoryPreset', RegisterCategoryPreset)
exports('GetCategoryPreset', GetCategoryPreset)
exports('getCategoryPreset', GetCategoryPreset)
exports('GetCategoryPresets', GetCategoryPresets)
exports('getCategoryPresets', GetCategoryPresets)
