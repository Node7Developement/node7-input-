local inputPromise = nil
local registeredCategories = {}

local function notify(message, notifyType)
    TriggerEvent('node7-core:client:Notify', tostring(message), notifyType or 'inform', 3500)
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
        default = data.default == true
    }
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
        list[#list + 1] = category
    end

    table.sort(list, function(a, b)
        if a.order == b.order then return a.label < b.label end
        return a.order < b.order
    end)

    return list
end

local function applyRegisteredCategories(data)
    if type(data.categories) == 'table' or type(data.categoryList) == 'table' or type(data.tabs) == 'table' then
        return data
    end

    local categories = GetCategories()
    if #categories > 0 then
        data.categories = categories
    end

    return data
end

AddEventHandler('onResourceStart', function(resourceName)
    if GetCurrentResourceName() ~= resourceName then return end
    Wait(750)
    setStyle()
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
    Wait(100)

    if type(data) ~= 'table' then return nil end
    if inputPromise then return nil end

    data = applyRegisteredCategories(data)

    inputPromise = promise.new()

    SetNuiFocus(true, true)
    SendNUIMessage({
        action = 'OPEN_MENU',
        data = data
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
            header = 'Character Details',
            submitText = 'Submit',
            categories = {
                { id = 'identity', label = 'Identity', order = 1, default = true },
                { id = 'background', label = 'Background', order = 2 },
                { id = 'status', label = 'Status', order = 3 }
            },
            inputs = {
                {
                    category = 'identity',
                    type = 'label',
                    text = 'Basic character details.'
                },
                {
                    category = 'identity',
                    type = 'text',
                    text = 'Character name',
                    name = 'character_name',
                    isRequired = true,
                    default = 'Micah Bell',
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
                    max = 80,
                    description = 'Allowed range: 18 to 80.'
                },
                {
                    category = 'background',
                    type = 'label',
                    text = 'Background information.'
                },
                {
                    category = 'background',
                    type = 'text',
                    text = 'Occupation',
                    name = 'occupation',
                    default = 'Outlaw',
                    maxLength = 32
                },
                {
                    category = 'background',
                    type = 'textarea',
                    text = 'Short note',
                    name = 'note',
                    maxLength = 120,
                    description = 'Optional short note.'
                },
                {
                    category = 'status',
                    type = 'list',
                    text = 'Alignment',
                    name = 'status',
                    options = {
                        { value = 'citizen', text = 'Citizen', description = 'Standard resident profile.' },
                        { value = 'law', text = 'Law', description = 'Law or government-aligned profile.' }
                    },
                    default = 'citizen'
                },
                {
                    category = 'status',
                    type = 'checkbox',
                    text = 'Flags',
                    name = 'flags',
                    options = {
                        { value = 'has_key', text = 'Has key', checked = true },
                        { value = 'premium', text = 'Premium', checked = false }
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
