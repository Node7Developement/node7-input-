CreateThread(function()
    Wait(500)
    print('^2[node7-input]^7 Parchment input v1.1.0 loaded.')
end)

-- ACE is handled by RedM command restriction using command.inputtest.
RegisterCommand(Config.TestCommand or 'inputtest', function(source)
    if source == 0 then
        return print('[node7-input] /inputtest must be used in-game.')
    end

    TriggerClientEvent('node7-input:client:testInput', source)
end, true)
