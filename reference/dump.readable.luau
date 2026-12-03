-- Static, non-executed recovery of dump.txt.
-- The VM dispatcher was lifted into structured branches and loops.
-- Function names are descriptive; captured slot indices remain where needed.
-- The payload was not executed during recovery.
local anti_tamper_fallback = nil
-- Readable static recovery from dump.txt.
-- Original program was not executed; branches preserve recovered control flow.
-- Runtime: Roblox/executor APIs; control flow is written with ordinary Lua branches.

-- Unpacks return values from the saved loadstring implementation.
local function return_values(UBR, XEx, Hu, la, bS_, u8Z, J6, ZO, Mx, QjS)
    if (Hu == 0) then
        return
    end
    if (Hu == 1) then
        return UBR[XEx]
    end
    if (Hu == -1) then
        local J6, ZO = {}, 0
        while ((XEx > 0) and (UBR[XEx] ~= bS_)) do
            ZO = (ZO + 1)
            J6[ZO] = UBR[XEx]
            UBR[XEx] = nil
            XEx = (XEx - 1)
        end
        if ((XEx > 0) and (UBR[XEx] == bS_)) then
            UBR[XEx] = nil
            XEx = (XEx - 1)
        end
        local Mx = {}
        for u8Z = 1, ZO do
            Mx[u8Z] = J6[((ZO - u8Z) + 1)]
        end
        return la(Mx, 1, ZO)
    end
    local QjS = {}
    for u8Z = 1, Hu do
        QjS[u8Z] = UBR[((XEx - Hu) + u8Z)]
    end
    return la(QjS, 1, Hu)
end

-- Forwards the intercepted arguments and records all returned values.
local function call_stack(XEx, Hu, la, bS_, u8Z, J6, ZO, Mx, QjS, ur, yv, Bp, jON, iCV, lw)
    local Mx, QjS, ur = {}, 0, {}
    if (u8Z == 1) then
        while ((Hu > 0) and (XEx[Hu] ~= ZO)) do
            QjS = (QjS + 1)
            Mx[QjS] = XEx[Hu]
            XEx[Hu] = nil
            Hu = (Hu - 1)
        end
        if ((Hu > 0) and (XEx[Hu] == ZO)) then
            XEx[Hu] = nil
            Hu = (Hu - 1)
        end
        local yv = {}
        for Bp = 1, QjS do
            yv[Bp] = Mx[((QjS - Bp) + 1)]
        end
        Mx = yv
    end
    for Bp = 1, la do
        ur[Bp] = XEx[((Hu - la) + Bp)]
    end
    for Bp = 1, la do
        XEx[Hu] = nil
        Hu = (Hu - 1)
    end
    local jON = XEx[Hu]
    XEx[Hu] = nil
    Hu = (Hu - 1)
    local iCV = {}
    for Bp = 1, la do
        iCV[Bp] = ur[Bp]
    end
    for Bp = 1, QjS do
        iCV[(la + Bp)] = Mx[Bp]
    end
    local lw = {jON(J6(iCV, 1, (la + QjS)))}
    if (bS_ == 0) then
        return Hu
    end
    if (bS_ == -1) then
        for Bp = 1, (#lw) do
            Hu = (Hu + 1)
            XEx[Hu] = lw[Bp]
        end
        return Hu
    end
    for Bp = 1, bS_ do
        Hu = (Hu + 1)
        XEx[Hu] = lw[Bp]
    end
    return Hu
end

local
    createDumperInterface,
    getDumpFileLength,
    formatByteCount,
    hoverInBackgroundA,
    hoverOutBackgroundA,
    hoverInBackgroundB,
    hoverOutBackgroundB,
    hoverInBackgroundC,
    hoverOutBackgroundC,
    hoverInBackgroundD,
    hoverOutBackgroundD,
    hoverInBackgroundE,
    hoverOutBackgroundE,
    hoverInText,
    hoverOutText,
    refreshDumpStatus,
    clearDumpFile,
    showNotification,
    beginWindowDrag,
    trackWindowDrag,
    moveWindowByPointer,
    endWindowDrag,
    scheduleCaptureRefresh,
    stopCapture,
    finishCaptureStatus,
    startCapture,
    onHookButton,
    confirmOverwrite,
    cancelOverwrite,
    dismissNotification,
    animateCaptureIndicator,
    setCaptureStatus,
    captureLoadstringInput,
    executeRemoteSource,
    destroyNotification,
    fetchRemoteSource

-- Создаёт окно и подключает его элементы.
createDumperInterface = function(parent_slots, parent_upvalues)
    local upvalues = {}
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5
        local la = unpack
        slots.tweenService = {v = slots.tweenService}
        slots.screenGui = {v = slots.screenGui}
        slots.tweenInfo = {v = slots.tweenInfo}
        slots.dumpFileLength = {v = slots.dumpFileLength}
        slots.formatByteCount = {v = slots.formatByteCount}
        slots.window = {v = slots.window}
        slots.slot_14 = {v = slots.slot_14}
        slots.slot_19 = {v = slots.slot_19}
        slots.slot_20 = {v = slots.slot_20}
        slots.slot_21 = {v = slots.slot_21}
        slots.slot_22 = {v = slots.slot_22}
        slots.slot_25 = {v = slots.slot_25}
        slots.slot_26 = {v = slots.slot_26}
        slots.slot_28 = {v = slots.slot_28}
        slots.slot_30 = {v = slots.slot_30}
        slots.slot_31 = {v = slots.slot_31}
        slots.slot_32 = {v = slots.slot_32}
        slots.slot_33 = {v = slots.slot_33}
        slots.slot_34 = {v = slots.slot_34}
        slots.slot_35 = {v = slots.slot_35}
        slots.slot_36 = {v = slots.slot_36}
        slots.slot_38 = {v = slots.slot_38}
        slots.slot_40 = {v = slots.slot_40}
        slots.slot_41 = {v = slots.slot_41}
        slots.slot_42 = {v = slots.slot_42}
        slots.slot_43 = {v = slots.slot_43}
        slots.slot_44 = {v = slots.slot_44}
        slots.slot_45 = {v = slots.slot_45}
        slots.slot_46 = {v = slots.slot_46}
        slots.slot_47 = {v = slots.slot_47}
        slots.slot_48 = {v = slots.slot_48}
        slots.slot_49 = {v = slots.slot_49}
        slots.slot_50 = {v = slots.slot_50}
        slots.slot_51 = {v = slots.slot_51}
        slots.slot_52 = {v = slots.slot_52}
        slots.slot_54 = {v = slots.slot_54}
        local bS_ = select("#", ...)
        local u8Z = 0
        for J6 = 1, bS_ do
            u8Z = (u8Z + 1)
            arguments[u8Z] = select(J6, ...)
        end
        temp1 = game
        temp2 = "CoreGui"
        temp1 = temp1.GetService(temp1, temp2)
        slots.coreGui = temp1
        temp1 = game
        temp2 = "TweenService"
        temp1 = temp1.GetService(temp1, temp2)
        slots.tweenService = {v = nil}
        slots.tweenService.v = temp1
        temp1 = game
        temp2 = "UserInputService"
        temp1 = temp1.GetService(temp1, temp2)
        slots.inputService = temp1
        temp1 = slots.coreGui
        temp2 = "DumperUI"
        temp1 = temp1.FindFirstChild(temp1, temp2)
        if temp1 then
            local yv = {slots.slot_62, slots.slot_56, slots.slot_11, slots.slot_10, slots.coreGui}
            slots.coreGui = yv[1]
            slots.slot_10 = yv[2]
            slots.slot_62 = yv[3]
            slots.slot_11 = yv[4]
            slots.slot_56 = yv[5]
            temp1 = slots.slot_56
            temp2 = "DumperUI"
            temp1 = temp1[temp2]
            temp1.Destroy(temp1)
            do
                local jON = {slots.slot_10, slots.slot_62, slots.slot_27, slots.slot_11, slots.slot_56}
                slots.slot_11 = jON[1]
                slots.slot_27 = jON[2]
                slots.slot_56 = jON[3]
                slots.slot_62 = jON[4]
                slots.slot_10 = jON[5]
            end
        else
            do
                local ur = {slots.slot_62, slots.slot_56, slots.slot_11, slots.slot_27, slots.slot_10, slots.coreGui}
                slots.coreGui = ur[1]
                slots.slot_11 = ur[2]
                slots.slot_27 = ur[3]
                slots.slot_56 = ur[4]
                slots.slot_62 = ur[5]
                slots.slot_10 = ur[6]
            end
        end
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "ScreenGui"
        temp1 = temp1(temp2)
        slots.screenGui = {v = nil}
        slots.screenGui.v = temp1
        slots.slot_15 = slots.screenGui.v
        slots.slot_0 = "DumperUI"
        slots.slot_15.Name = slots.slot_0
        slots.slot_15 = slots.screenGui.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.ResetOnSpawn = slots.slot_0
        slots.slot_15 = slots.screenGui.v
        slots.slot_0 = slots.slot_10
        slots.slot_15.Parent = slots.slot_0
        temp1 = TweenInfo
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0.22
        temp3 = Enum
        temp4 = "EasingStyle"
        temp3 = temp3[temp4]
        temp4 = "Quart"
        temp3 = temp3[temp4]
        temp4 = Enum
        temp5 = "EasingDirection"
        temp4 = temp4[temp5]
        temp5 = "Out"
        temp4 = temp4[temp5]
        temp1 = temp1(temp2, temp3, temp4)
        slots.tweenInfo = {v = nil}
        slots.tweenInfo.v = temp1
        slots.dumpFileLength = {v = nil}
        slots.dumpFileLength.v = getDumpFileLength(slots, upvalues)
        slots.formatByteCount = {v = nil}
        slots.formatByteCount.v = formatByteCount(slots, upvalues)
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp1 = temp1(temp2)
        slots.window = {v = nil}
        slots.window.v = temp1
        slots.slot_15 = slots.window.v
        slots.slot_0 = "Win"
        slots.slot_15.Name = slots.slot_0
        slots.slot_15 = slots.window.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 400
        temp4 = 0
        temp5 = 155
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.window.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0.5
        slots.slot_0 = 200
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0.5
        slots.slot_0 = 120
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.window.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 13
        temp3 = 13
        temp4 = 18
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.window.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        slots.slot_15 = slots.window.v
        temp1 = true
        slots.slot_0 = temp1
        slots.slot_15.ClipsDescendants = slots.slot_0
        slots.slot_15 = slots.window.v
        slots.slot_0 = slots.screenGui.v
        slots.slot_15.Parent = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 6
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_68 = temp1
        slots.slot_15 = slots.slot_68
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 28
        temp3 = 28
        temp4 = 40
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.Color = slots.slot_0
        slots.slot_15 = slots.slot_68
        slots.slot_0 = 1
        slots.slot_15.Thickness = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_16 = temp1
        slots.slot_15 = slots.slot_16
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        temp3 = 0
        temp4 = 0
        temp5 = 34
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_16
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 9
        temp3 = 9
        temp4 = 13
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_16
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_16
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 6
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.slot_16
        temp1 = temp1(temp2, temp3)
        slots.slot_58 = temp1
        slots.slot_15 = slots.slot_58
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        temp3 = 0
        temp4 = 0
        temp5 = 8
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_58
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 0
        temp4 = 1
        slots.slot_0 = 8
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_58
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 9
        temp3 = 9
        temp4 = 13
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_58
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextLabel"
        temp3 = slots.slot_16
        temp1 = temp1(temp2, temp3)
        slots.slot_69 = temp1
        slots.slot_15 = slots.slot_69
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 48
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 1
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_69
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_69
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_69
        slots.slot_0 = "loadstring dumper by 2zvh"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_69
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 175
        temp3 = 175
        temp4 = 195
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_69
        slots.slot_0 = 12
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_69
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "GothamMedium"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_69
        temp1 = Enum
        temp2 = "TextXAlignment"
        temp1 = temp1[temp2]
        temp2 = "Left"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.TextXAlignment = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.slot_16
        temp1 = temp1(temp2, temp3)
        slots.slot_14 = {v = nil}
        slots.slot_14.v = temp1
        slots.slot_15 = slots.slot_14.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 6
        temp4 = 0
        temp5 = 6
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_14.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 16
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0.5
        slots.slot_0 = 3
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_14.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 55
        temp3 = 55
        temp4 = 75
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_14.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_14.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0.5
        temp3 = 0
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_29 = temp1
        slots.slot_15 = slots.slot_29
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        temp3 = 0
        temp4 = 0
        temp5 = 1
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_29
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 0
        temp4 = 0
        temp5 = 34
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_29
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 22
        temp3 = 22
        temp4 = 34
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_29
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextLabel"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_13 = temp1
        slots.slot_15 = slots.slot_13
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 13
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_13
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 44
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_13
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_13
        slots.slot_0 = "target url"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_13
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 75
        temp3 = 75
        temp4 = 100
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_13
        slots.slot_0 = 10
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_13
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "GothamMedium"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_13
        temp1 = Enum
        temp2 = "TextXAlignment"
        temp1 = temp1[temp2]
        temp2 = "Left"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.TextXAlignment = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_27 = temp1
        slots.slot_15 = slots.slot_27
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 30
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_27
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 59
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_27
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 17
        temp3 = 17
        temp4 = 24
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_27
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_27
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 4
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.slot_27
        temp1 = temp1(temp2, temp3)
        slots.slot_12 = temp1
        slots.slot_15 = slots.slot_12
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 28
        temp3 = 28
        temp4 = 42
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.Color = slots.slot_0
        slots.slot_15 = slots.slot_12
        slots.slot_0 = 1
        slots.slot_15.Thickness = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextBox"
        temp3 = slots.slot_27
        temp1 = temp1(temp2, temp3)
        slots.slot_19 = {v = nil}
        slots.slot_19.v = temp1
        slots.slot_15 = slots.slot_19.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 16
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 1
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 8
        temp4 = 0
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        slots.slot_0 = "https://"
        slots.slot_15.PlaceholderText = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 60
        temp3 = 60
        temp4 = 82
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.PlaceholderColor3 = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        slots.slot_0 = ""
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 185
        temp3 = 185
        temp4 = 205
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        slots.slot_0 = 12
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "Code"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        temp1 = Enum
        temp2 = "TextXAlignment"
        temp1 = temp1[temp2]
        temp2 = "Left"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.TextXAlignment = slots.slot_0
        slots.slot_15 = slots.slot_19.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.ClearTextOnFocus = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextButton"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_20 = {v = nil}
        slots.slot_20.v = temp1
        slots.slot_15 = slots.slot_20.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 30
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_20.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 97
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_20.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 18
        temp3 = 18
        temp4 = 28
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_20.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        slots.slot_15 = slots.slot_20.v
        slots.slot_0 = "hook"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_20.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 145
        temp3 = 150
        temp4 = 220
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_20.v
        slots.slot_0 = 12
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_20.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "GothamMedium"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_20.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.AutoButtonColor = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_20.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 4
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.slot_20.v
        temp1 = temp1(temp2, temp3)
        slots.slot_21 = {v = nil}
        slots.slot_21.v = temp1
        slots.slot_15 = slots.slot_21.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 50
        temp3 = 54
        temp4 = 115
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.Color = slots.slot_0
        slots.slot_15 = slots.slot_21.v
        slots.slot_0 = 1
        slots.slot_15.Thickness = slots.slot_0
        temp1 = slots.slot_20.v
        temp2 = "MouseEnter"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverInBackgroundA(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_20.v
        temp2 = "MouseLeave"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverOutBackgroundA(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_22 = {v = nil}
        slots.slot_22.v = temp1
        slots.slot_15 = slots.slot_22.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 30
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_22.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 97
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_22.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 17
        temp3 = 13
        temp4 = 8
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_22.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        slots.slot_15 = slots.slot_22.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.Visible = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_22.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 4
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.slot_22.v
        temp1 = temp1(temp2, temp3)
        slots.slot_5 = temp1
        slots.slot_15 = slots.slot_5
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 62
        temp3 = 46
        temp4 = 16
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.Color = slots.slot_0
        slots.slot_15 = slots.slot_5
        slots.slot_0 = 1
        slots.slot_15.Thickness = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.slot_22.v
        temp1 = temp1(temp2, temp3)
        slots.slot_23 = temp1
        slots.slot_15 = slots.slot_23
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 5
        temp4 = 0
        temp5 = 5
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_23
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 9
        temp4 = 0.5
        slots.slot_0 = 2
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_23
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 195
        temp3 = 150
        temp4 = 55
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_23
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_23
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0.5
        temp3 = 0
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextLabel"
        temp3 = slots.slot_22.v
        temp1 = temp1(temp2, temp3)
        slots.slot_25 = {v = nil}
        slots.slot_25.v = temp1
        slots.slot_15 = slots.slot_25.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 148
        temp4 = 1
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_25.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 20
        temp4 = 0
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_25.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_25.v
        slots.slot_0 = "dump found \226\128\148 overwrite?"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_25.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 145
        temp3 = 110
        temp4 = 45
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_25.v
        slots.slot_0 = 10
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_25.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "Gotham"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_25.v
        temp1 = Enum
        temp2 = "TextXAlignment"
        temp1 = temp1[temp2]
        temp2 = "Left"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.TextXAlignment = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextButton"
        temp3 = slots.slot_22.v
        temp1 = temp1(temp2, temp3)
        slots.slot_26 = {v = nil}
        slots.slot_26.v = temp1
        slots.slot_15 = slots.slot_26.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 72
        temp4 = 0
        temp5 = 20
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_26.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 158
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0.5
        slots.slot_0 = 10
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_26.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 20
        temp3 = 11
        temp4 = 11
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_26.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        slots.slot_15 = slots.slot_26.v
        slots.slot_0 = "overwrite"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_26.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 190
        temp3 = 70
        temp4 = 70
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_26.v
        slots.slot_0 = 10
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_26.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "GothamMedium"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_26.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.AutoButtonColor = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_26.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 3
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.slot_26.v
        temp1 = temp1(temp2, temp3)
        slots.slot_61 = temp1
        slots.slot_15 = slots.slot_61
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 68
        temp3 = 24
        temp4 = 24
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.Color = slots.slot_0
        slots.slot_15 = slots.slot_61
        slots.slot_0 = 1
        slots.slot_15.Thickness = slots.slot_0
        temp1 = slots.slot_26.v
        temp2 = "MouseEnter"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverInBackgroundB(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_26.v
        temp2 = "MouseLeave"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverOutBackgroundB(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextButton"
        temp3 = slots.slot_22.v
        temp1 = temp1(temp2, temp3)
        slots.slot_28 = {v = nil}
        slots.slot_28.v = temp1
        slots.slot_15 = slots.slot_28.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 56
        temp4 = 0
        temp5 = 20
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_28.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 74
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0.5
        slots.slot_0 = 10
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_28.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 14
        temp3 = 14
        temp4 = 22
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_28.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        slots.slot_15 = slots.slot_28.v
        slots.slot_0 = "append"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_28.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 90
        temp3 = 90
        temp4 = 125
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_28.v
        slots.slot_0 = 10
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_28.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "GothamMedium"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_28.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.AutoButtonColor = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_28.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 3
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.slot_28.v
        temp1 = temp1(temp2, temp3)
        slots.slot_2 = temp1
        slots.slot_15 = slots.slot_2
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 30
        temp3 = 30
        temp4 = 50
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.Color = slots.slot_0
        slots.slot_15 = slots.slot_2
        slots.slot_0 = 1
        slots.slot_15.Thickness = slots.slot_0
        temp1 = slots.slot_28.v
        temp2 = "MouseEnter"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverInBackgroundC(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_28.v
        temp2 = "MouseLeave"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverOutBackgroundC(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_30 = {v = nil}
        slots.slot_30.v = temp1
        slots.slot_15 = slots.slot_30.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 1
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_30.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 133
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_30.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 22
        temp3 = 22
        temp4 = 34
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_30.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        slots.slot_15 = slots.slot_30.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.Visible = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_31 = {v = nil}
        slots.slot_31.v = temp1
        slots.slot_15 = slots.slot_31.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 14
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_31.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 143
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_31.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_31.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.Visible = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.slot_31.v
        temp1 = temp1(temp2, temp3)
        slots.slot_32 = {v = nil}
        slots.slot_32.v = temp1
        slots.slot_15 = slots.slot_32.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 6
        temp4 = 0
        temp5 = 6
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_32.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 0
        temp4 = 0.5
        slots.slot_0 = 3
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_32.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 78
        temp3 = 200
        temp4 = 78
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_32.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_32.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0.5
        temp3 = 0
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextLabel"
        temp3 = slots.slot_31.v
        temp1 = temp1(temp2, temp3)
        slots.slot_33 = {v = nil}
        slots.slot_33.v = temp1
        slots.slot_15 = slots.slot_33.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 14
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 1
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_33.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 14
        temp4 = 0
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_33.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_33.v
        slots.slot_0 = "intercepting..."
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_33.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 115
        temp3 = 115
        temp4 = 140
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_33.v
        slots.slot_0 = 11
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_33.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "Gotham"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_33.v
        temp1 = Enum
        temp2 = "TextXAlignment"
        temp1 = temp1[temp2]
        temp2 = "Left"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.TextXAlignment = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextLabel"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_34 = {v = nil}
        slots.slot_34.v = temp1
        slots.slot_15 = slots.slot_34.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 14
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_34.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 160
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_34.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_34.v
        slots.slot_0 = "0 captures"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_34.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 70
        temp3 = 70
        temp4 = 95
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_34.v
        slots.slot_0 = 11
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_34.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "Gotham"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_34.v
        temp1 = Enum
        temp2 = "TextXAlignment"
        temp1 = temp1[temp2]
        temp2 = "Left"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.TextXAlignment = slots.slot_0
        slots.slot_15 = slots.slot_34.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.Visible = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextLabel"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_35 = {v = nil}
        slots.slot_35.v = temp1
        slots.slot_15 = slots.slot_35.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 14
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_35.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 177
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_35.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_35.v
        slots.slot_0 = "script done loading?"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_35.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 155
        temp3 = 155
        temp4 = 175
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_35.v
        slots.slot_0 = 11
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_35.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "GothamMedium"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_35.v
        temp1 = Enum
        temp2 = "TextXAlignment"
        temp1 = temp1[temp2]
        temp2 = "Left"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.TextXAlignment = slots.slot_0
        slots.slot_15 = slots.slot_35.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.Visible = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextButton"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_36 = {v = nil}
        slots.slot_36.v = temp1
        slots.slot_15 = slots.slot_36.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 90
        temp4 = 0
        temp5 = 26
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 194
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 15
        temp3 = 22
        temp4 = 15
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        slots.slot_0 = "yes, stop"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 88
        temp3 = 195
        temp4 = 88
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        slots.slot_0 = 11
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "GothamMedium"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.AutoButtonColor = slots.slot_0
        slots.slot_15 = slots.slot_36.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.Visible = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_36.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 4
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.slot_36.v
        temp1 = temp1(temp2, temp3)
        slots.slot_66 = temp1
        slots.slot_15 = slots.slot_66
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 34
        temp3 = 74
        temp4 = 34
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.Color = slots.slot_0
        slots.slot_15 = slots.slot_66
        slots.slot_0 = 1
        slots.slot_15.Thickness = slots.slot_0
        temp1 = slots.slot_36.v
        temp2 = "MouseEnter"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverInBackgroundD(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_36.v
        temp2 = "MouseLeave"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverOutBackgroundD(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextButton"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_38 = {v = nil}
        slots.slot_38.v = temp1
        slots.slot_15 = slots.slot_38.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 90
        temp4 = 0
        temp5 = 26
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 108
        temp4 = 0
        temp5 = 194
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 18
        temp3 = 18
        temp4 = 26
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        slots.slot_0 = "not yet"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 105
        temp3 = 105
        temp4 = 135
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.TextColor3 = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        slots.slot_0 = 11
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "GothamMedium"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.AutoButtonColor = slots.slot_0
        slots.slot_15 = slots.slot_38.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.Visible = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_38.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 4
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.slot_38.v
        temp1 = temp1(temp2, temp3)
        slots.slot_65 = temp1
        slots.slot_15 = slots.slot_65
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 32
        temp3 = 32
        temp4 = 48
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.Color = slots.slot_0
        slots.slot_15 = slots.slot_65
        slots.slot_0 = 1
        slots.slot_15.Thickness = slots.slot_0
        temp1 = slots.slot_38.v
        temp2 = "MouseEnter"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverInBackgroundE(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_38.v
        temp2 = "MouseLeave"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverOutBackgroundE(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_40 = {v = nil}
        slots.slot_40.v = temp1
        slots.slot_15 = slots.slot_40.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 1
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_40.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 133
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_40.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 20
        temp3 = 20
        temp4 = 30
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_0 = temp1
        slots.slot_15.BackgroundColor3 = slots.slot_0
        slots.slot_15 = slots.slot_40.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.window.v
        temp1 = temp1(temp2, temp3)
        slots.slot_41 = {v = nil}
        slots.slot_41.v = temp1
        slots.slot_15 = slots.slot_41.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 24
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0
        temp5 = 14
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_41.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 12
        temp4 = 0
        temp5 = 137
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_41.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.slot_41.v
        temp1 = temp1(temp2, temp3)
        slots.slot_42 = {v = nil}
        slots.slot_42.v = temp1
        slots.slot_15 = slots.slot_42.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 5
        temp4 = 0
        temp5 = 5
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_42.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 0
        temp4 = 0.5
        slots.slot_0 = 2
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_42.v
        slots.slot_0 = 0
        slots.slot_15.BorderSizePixel = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_42.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0.5
        temp3 = 0
        temp1 = temp1(temp2, temp3)
        slots.slot_0 = temp1
        slots.slot_15.CornerRadius = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextLabel"
        temp3 = slots.slot_41.v
        temp1 = temp1(temp2, temp3)
        slots.slot_43 = {v = nil}
        slots.slot_43.v = temp1
        slots.slot_15 = slots.slot_43.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 50
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 1
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_43.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 10
        temp4 = 0
        temp5 = 0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_43.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_43.v
        slots.slot_0 = 10
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_43.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "Gotham"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_43.v
        temp1 = Enum
        temp2 = "TextXAlignment"
        temp1 = temp1[temp2]
        temp2 = "Left"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.TextXAlignment = slots.slot_0
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "TextButton"
        temp3 = slots.slot_41.v
        temp1 = temp1(temp2, temp3)
        slots.slot_44 = {v = nil}
        slots.slot_44.v = temp1
        slots.slot_15 = slots.slot_44.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 36
        temp4 = 0
        temp5 = 12
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Size = slots.slot_0
        slots.slot_15 = slots.slot_44.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        slots.slot_0 = 36
        slots.slot_0 = (-slots.slot_0)
        temp3 = slots.slot_0
        temp4 = 0.5
        slots.slot_0 = 6
        slots.slot_0 = (-slots.slot_0)
        temp5 = slots.slot_0
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_0 = temp1
        slots.slot_15.Position = slots.slot_0
        slots.slot_15 = slots.slot_44.v
        slots.slot_0 = 1
        slots.slot_15.BackgroundTransparency = slots.slot_0
        slots.slot_15 = slots.slot_44.v
        slots.slot_0 = "clear"
        slots.slot_15.Text = slots.slot_0
        slots.slot_15 = slots.slot_44.v
        slots.slot_0 = 10
        slots.slot_15.TextSize = slots.slot_0
        slots.slot_15 = slots.slot_44.v
        temp1 = Enum
        temp2 = "Font"
        temp1 = temp1[temp2]
        temp2 = "Gotham"
        temp1 = temp1[temp2]
        slots.slot_0 = temp1
        slots.slot_15.Font = slots.slot_0
        slots.slot_15 = slots.slot_44.v
        temp1 = false
        slots.slot_0 = temp1
        slots.slot_15.AutoButtonColor = slots.slot_0
        temp1 = slots.slot_44.v
        temp2 = "MouseEnter"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverInText(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_44.v
        temp2 = "MouseLeave"
        temp1 = temp1[temp2]
        slots.slot_15 = hoverOutText(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        slots.slot_45 = {v = nil}
        slots.slot_45.v = refreshDumpStatus(slots, upvalues)
        temp1 = slots.slot_45.v
        temp1()
        temp1 = slots.slot_44.v
        temp2 = "MouseButton1Click"
        temp1 = temp1[temp2]
        slots.slot_15 = clearDumpFile(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        slots.slot_15 = showNotification(slots, upvalues)
        temp1 = slots.slot_15
        Notify = temp1
        temp1 = nil
        temp2 = nil
        temp3 = nil
        temp4 = nil
        slots.slot_49 = {v = nil}
        slots.slot_49.v = temp4
        slots.slot_48 = {v = nil}
        slots.slot_48.v = temp3
        slots.slot_47 = {v = nil}
        slots.slot_47.v = temp2
        slots.slot_46 = {v = nil}
        slots.slot_46.v = temp1
        temp1 = slots.window.v
        temp2 = "InputBegan"
        temp1 = temp1[temp2]
        slots.slot_15 = beginWindowDrag(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.window.v
        temp2 = "InputChanged"
        temp1 = temp1[temp2]
        slots.slot_15 = trackWindowDrag(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.inputService
        temp2 = "InputChanged"
        temp1 = temp1[temp2]
        slots.slot_15 = moveWindowByPointer(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.window.v
        temp2 = "InputEnded"
        temp1 = temp1[temp2]
        slots.slot_15 = endWindowDrag(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = false
        slots.slot_50 = {v = nil}
        slots.slot_50.v = temp1
        temp1 = 0
        slots.slot_51 = {v = nil}
        slots.slot_51.v = temp1
        slots.slot_52 = {v = nil}
        slots.slot_52.v = scheduleCaptureRefresh(slots, upvalues)
        slots.slot_60 = stopCapture(slots, upvalues)
        temp1 = slots.slot_36.v
        temp2 = "MouseButton1Click"
        temp1 = temp1[temp2]
        temp2 = slots.slot_60
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_38.v
        temp2 = "MouseButton1Click"
        temp1 = temp1[temp2]
        slots.slot_15 = finishCaptureStatus(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        slots.slot_54 = {v = nil}
        slots.slot_54.v = startCapture(slots, upvalues)
        temp1 = slots.slot_20.v
        temp2 = "MouseButton1Click"
        temp1 = temp1[temp2]
        slots.slot_15 = onHookButton(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_26.v
        temp2 = "MouseButton1Click"
        temp1 = temp1[temp2]
        slots.slot_15 = confirmOverwrite(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        temp1 = slots.slot_28.v
        temp2 = "MouseButton1Click"
        temp1 = temp1[temp2]
        slots.slot_15 = cancelOverwrite(slots, upvalues)
        temp2 = slots.slot_15
        temp1.Connect(temp1, temp2)
        return
    end
end

-- Возвращает размер существующего dump.txt.
getDumpFileLength = function(parent_slots, parent_upvalues)
    local upvalues = {}
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2
        local lw = unpack
        temp1 = isfile
        temp2 = "dump.txt"
        temp1 = temp1(temp2)
        slots.slot_6 = temp1
        slots.slot_6 = not slots.slot_6
        temp1 = slots.slot_6
        if temp1 then
            local Mx = {slots.slot_13, slots.slot_18, slots.slot_7, slots.slot_9, slots.slot_16}
            slots.slot_9 = Mx[1]
            slots.slot_7 = Mx[2]
            slots.slot_13 = Mx[3]
            slots.slot_16 = Mx[4]
            slots.slot_18 = Mx[5]
            temp1 = 0
            return temp1
        else
            local ZO = {slots.slot_13, slots.slot_21, slots.slot_18, slots.slot_7, slots.slot_9, slots.slot_16}
            slots.slot_9 = ZO[1]
            slots.slot_18 = ZO[2]
            slots.slot_13 = ZO[3]
            slots.slot_21 = ZO[4]
            slots.slot_16 = ZO[5]
            slots.slot_7 = ZO[6]
            temp1 = readfile
            temp2 = "dump.txt"
            temp1 = temp1(temp2)
            slots.slot_6 = temp1
            slots.slot_6 = (#slots.slot_6)
            temp1 = slots.slot_6
            return temp1
        end
    end
end

-- Форматирует размер файла для интерфейса.
formatByteCount = function(parent_slots, parent_upvalues)
    local upvalues = {}
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3
        local la = unpack
        slots.slot_10 = ...
        temp1 = slots.slot_10
        temp2 = 0
        temp1 = (temp1 <= temp2)
        if temp1 then
            local UBR = {slots.slot_3, slots.slot_4, slots.slot_8, slots.slot_10, slots.slot_16, slots.slot_2}
            slots.slot_8 = UBR[1]
            slots.slot_16 = UBR[2]
            slots.slot_4 = UBR[3]
            slots.slot_2 = UBR[4]
            slots.slot_10 = UBR[5]
            slots.slot_3 = UBR[6]
            temp1 = "0b"
            return temp1
        else
            local lw = {slots.slot_3, slots.slot_4, slots.slot_8, slots.slot_10, slots.slot_16}
            slots.slot_4 = lw[1]
            slots.slot_16 = lw[2]
            slots.slot_10 = lw[3]
            slots.slot_3 = lw[4]
            slots.slot_8 = lw[5]
            temp1 = math
            temp2 = "floor"
            temp1 = temp1[temp2]
            temp2 = slots.slot_3
            temp3 = 102.4
            temp2 = (temp2 / temp3)
            temp1 = temp1(temp2)
            temp2 = 10
            temp1 = (temp1 / temp2)
            slots.slot_5 = temp1
            temp1 = slots.slot_5
            temp2 = 0.1
            temp1 = (temp1 >= temp2)
            slots.slot_7 = temp1
            if slots.slot_7 then
                do
                    local u8Z = {slots.slot_4, slots.slot_16, slots.slot_10, slots.slot_3, slots.slot_8, slots.slot_2}
                    slots.slot_10 = u8Z[1]
                    slots.slot_3 = u8Z[2]
                    slots.slot_4 = u8Z[3]
                    slots.slot_16 = u8Z[4]
                    slots.slot_2 = u8Z[5]
                    slots.slot_8 = u8Z[6]
                    do
                        temp1 = slots.slot_5
                        temp2 = "kb"
                        temp1 = (temp1 .. temp2)
                        slots.slot_7 = temp1
                        local ur = {slots.slot_10, slots.slot_16, slots.slot_2, slots.slot_8}
                        slots.slot_8 = ur[1]
                        slots.slot_2 = ur[2]
                        slots.slot_16 = ur[3]
                        slots.slot_10 = ur[4]
                    end
                end
            else
                local J6 = {slots.slot_4, slots.slot_16, slots.slot_10, slots.slot_3, slots.slot_8, slots.slot_2}
                slots.slot_8 = J6[1]
                slots.slot_3 = J6[2]
                slots.slot_4 = J6[3]
                slots.slot_2 = J6[4]
                slots.slot_16 = J6[5]
                slots.slot_10 = J6[6]
            end
            slots.slot_10 = slots.slot_7
            temp1 = slots.slot_10
            if not temp1 then
                local u8Z = {slots.slot_8, slots.slot_4, slots.slot_2, slots.slot_16, slots.slot_10}
                slots.slot_16 = u8Z[1]
                slots.slot_8 = u8Z[2]
                slots.slot_10 = u8Z[3]
                slots.slot_4 = u8Z[4]
                slots.slot_2 = u8Z[5]
                do
                    temp1 = slots.slot_10
                    temp2 = "b"
                    temp1 = (temp1 .. temp2)
                    slots.slot_2 = temp1
                    local jON = {slots.slot_16, slots.slot_3, slots.slot_8, slots.slot_10, slots.slot_4, slots.slot_2}
                    slots.slot_3 = jON[1]
                    slots.slot_4 = jON[2]
                    slots.slot_16 = jON[3]
                    slots.slot_2 = jON[4]
                    slots.slot_8 = jON[5]
                    slots.slot_10 = jON[6]
                end
            else
                local bS_ = {slots.slot_8, slots.slot_3, slots.slot_4, slots.slot_16}
                slots.slot_3 = bS_[1]
                slots.slot_4 = bS_[2]
                slots.slot_16 = bS_[3]
                slots.slot_8 = bS_[4]
            end
            temp1 = slots.slot_10
            return temp1
        end
    end
end

-- Анимирует фон кнопки при наведении.
hoverInBackgroundA = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_20
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local iCV = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.12
            temp3 = temp3(temp4)
            slots.slot_24 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 24
            temp6 = 24
            temp7 = 40
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_12 = temp4
            slots.slot_24.BackgroundColor3 = slots.slot_12
            temp4 = slots.slot_24
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local la = {slots.slot_4, slots.slot_7, slots.slot_21, slots.slot_26}
            slots.slot_7 = la[1]
            slots.slot_21 = la[2]
            slots.slot_26 = la[3]
            slots.slot_4 = la[4]
            return
        end
    end
end

-- Возвращает цвет кнопки после наведения.
hoverOutBackgroundA = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_20
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local u8Z = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.12
            temp3 = temp3(temp4)
            slots.slot_7 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 18
            temp6 = 18
            temp7 = 28
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_8 = temp4
            slots.slot_7.BackgroundColor3 = slots.slot_8
            temp4 = slots.slot_7
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local QjS = {slots.slot_3, slots.slot_6, slots.slot_21, slots.slot_23, slots.slot_11, slots.slot_25}
            slots.slot_25 = QjS[1]
            slots.slot_3 = QjS[2]
            slots.slot_6 = QjS[3]
            slots.slot_21 = QjS[4]
            slots.slot_23 = QjS[5]
            slots.slot_11 = QjS[6]
            return
        end
    end
end

-- Анимирует фон кнопки при наведении.
hoverInBackgroundB = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_26
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local jON = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.1
            temp3 = temp3(temp4)
            slots.slot_0 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 28
            temp6 = 16
            temp7 = 16
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_4 = temp4
            slots.slot_0.BackgroundColor3 = slots.slot_4
            temp4 = slots.slot_0
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local UBR = {slots.slot_9, slots.slot_7, slots.slot_5, slots.slot_15, slots.slot_16}
            slots.slot_16 = UBR[1]
            slots.slot_15 = UBR[2]
            slots.slot_7 = UBR[3]
            slots.slot_5 = UBR[4]
            slots.slot_9 = UBR[5]
            return
        end
    end
end

-- Возвращает цвет кнопки после наведения.
hoverOutBackgroundB = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_26
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local la = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.1
            temp3 = temp3(temp4)
            slots.slot_11 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 20
            temp6 = 11
            temp7 = 11
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_17 = temp4
            slots.slot_11.BackgroundColor3 = slots.slot_17
            temp4 = slots.slot_11
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local u8Z = {slots.slot_15, slots.slot_4, slots.slot_8, slots.slot_14}
            slots.slot_8 = u8Z[1]
            slots.slot_14 = u8Z[2]
            slots.slot_4 = u8Z[3]
            slots.slot_15 = u8Z[4]
            return
        end
    end
end

-- Анимирует фон кнопки при наведении.
hoverInBackgroundC = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_28
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local QjS = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = nil
            temp4 = 0.1
            temp3 = temp3(temp4)
            slots.slot_5 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = nil
            temp5 = 20
            temp6 = 20
            temp7 = 32
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_15 = temp4
            slots.slot_5.BackgroundColor3 = slots.slot_15
            temp4 = slots.slot_5
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local jON = {slots.slot_12, slots.slot_15}
            slots.slot_15 = jON[1]
            slots.slot_12 = jON[2]
            return
        end
    end
end

-- Возвращает цвет кнопки после наведения.
hoverOutBackgroundC = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_28
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local UBR = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.1
            temp3 = temp3(temp4)
            slots.slot_21 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 14
            temp6 = 14
            temp7 = 22
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_13 = temp4
            slots.slot_21.BackgroundColor3 = slots.slot_13
            temp4 = slots.slot_21
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local Hu = {slots.slot_8, slots.slot_2, slots.slot_18, slots.slot_16, slots.slot_19, slots.slot_12}
            slots.slot_18 = Hu[1]
            slots.slot_8 = Hu[2]
            slots.slot_16 = Hu[3]
            slots.slot_12 = Hu[4]
            slots.slot_2 = Hu[5]
            slots.slot_19 = Hu[6]
            return
        end
    end
end

-- Анимирует фон кнопки при наведении.
hoverInBackgroundD = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_36
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local ZO = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.12
            temp3 = temp3(temp4)
            slots.slot_2 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 20
            temp6 = 32
            temp7 = 20
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_17 = temp4
            slots.slot_2.BackgroundColor3 = slots.slot_17
            temp4 = slots.slot_2
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local QjS = {slots.slot_15, slots.slot_12, slots.slot_21, slots.slot_1, slots.slot_14}
            slots.slot_14 = QjS[1]
            slots.slot_1 = QjS[2]
            slots.slot_12 = QjS[3]
            slots.slot_21 = QjS[4]
            slots.slot_15 = QjS[5]
            return
        end
    end
end

-- Возвращает цвет кнопки после наведения.
hoverOutBackgroundD = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_36
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local iCV = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.12
            temp3 = temp3(temp4)
            slots.slot_6 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 15
            temp6 = 22
            temp7 = 15
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_10 = temp4
            slots.slot_6.BackgroundColor3 = slots.slot_10
            temp4 = slots.slot_6
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local UBR = {slots.slot_2, slots.slot_4, slots.slot_18, slots.slot_3, slots.slot_11}
            slots.slot_18 = UBR[1]
            slots.slot_2 = UBR[2]
            slots.slot_4 = UBR[3]
            slots.slot_11 = UBR[4]
            slots.slot_3 = UBR[5]
            return
        end
    end
end

-- Анимирует фон кнопки при наведении.
hoverInBackgroundE = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_38
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local bS_ = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = nil
            temp4 = 0.12
            temp3 = temp3(temp4)
            slots.slot_17 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = nil
            temp5 = 24
            temp6 = 24
            temp7 = 36
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_22 = temp4
            slots.slot_17.BackgroundColor3 = slots.slot_22
            temp4 = slots.slot_17
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local QjS = {slots.slot_23, slots.slot_19, slots.slot_20, slots.slot_3, slots.slot_8}
            slots.slot_19 = QjS[1]
            slots.slot_3 = QjS[2]
            slots.slot_8 = QjS[3]
            slots.slot_23 = QjS[4]
            slots.slot_20 = QjS[5]
            return
        end
    end
end

-- Возвращает цвет кнопки после наведения.
hoverOutBackgroundE = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_38
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local yv = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.12
            temp3 = temp3(temp4)
            slots.slot_11 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 18
            temp6 = 18
            temp7 = 26
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_19 = temp4
            slots.slot_11.BackgroundColor3 = slots.slot_19
            temp4 = slots.slot_11
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local lw = {slots.slot_9, slots.slot_8, slots.slot_11, slots.slot_6, slots.slot_10}
            slots.slot_10 = lw[1]
            slots.slot_11 = lw[2]
            slots.slot_8 = lw[3]
            slots.slot_9 = lw[4]
            slots.slot_6 = lw[5]
            return
        end
    end
end

-- Анимирует цвет текста при наведении.
hoverInText = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.tweenService
    upvalues.capture_2 = parent_slots.slot_44
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local Hu = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.1
            temp3 = temp3(temp4)
            slots.slot_15 = {}
            temp4 = Color3
            temp5 = "fromRGB"
            temp4 = temp4[temp5]
            temp5 = 190
            temp6 = 80
            temp7 = 80
            temp4 = temp4(temp5, temp6, temp7)
            slots.slot_12 = temp4
            slots.slot_15.TextColor3 = slots.slot_12
            temp4 = slots.slot_15
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local bS_ = {slots.slot_5, slots.slot_1, slots.slot_13, slots.slot_8}
            slots.slot_8 = bS_[1]
            slots.slot_13 = bS_[2]
            slots.slot_1 = bS_[3]
            slots.slot_5 = bS_[4]
            return
        end
    end
end

-- Возвращает цвет текста после наведения.
hoverOutText = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.dumpFileLength
    upvalues.capture_2 = parent_slots.tweenService
    upvalues.capture_3 = parent_slots.slot_44
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local Mx = unpack
        temp1 = upvalues.capture_1.v
        temp1 = temp1()
        temp2 = 0
        temp1 = (temp1 > temp2)
        slots.slot_15 = temp1
        temp1 = upvalues.capture_2.v
        temp2 = upvalues.capture_3.v
        temp3 = TweenInfo
        temp4 = "new"
        temp3 = temp3[temp4]
        temp4 = 0.1
        temp3 = temp3(temp4)
        slots.slot_4 = {}
        slots.slot_9 = slots.slot_15
        if not slots.slot_9 then
            local ur = {slots.slot_27, slots.slot_18, slots.slot_4, slots.slot_17, slots.slot_14, slots.slot_23}
            slots.slot_18 = ur[1]
            slots.slot_17 = ur[2]
            slots.slot_14 = ur[3]
            slots.slot_27 = ur[4]
            slots.slot_23 = ur[5]
            slots.slot_4 = ur[6]
        else
            local QjS = {slots.slot_18, slots.slot_4, slots.slot_17, slots.slot_14, slots.slot_23}
            slots.slot_17 = QjS[1]
            slots.slot_14 = QjS[2]
            slots.slot_18 = QjS[3]
            slots.slot_23 = QjS[4]
            slots.slot_4 = QjS[5]
            do
                temp4 = Color3
                temp5 = "fromRGB"
                temp4 = temp4[temp5]
                temp5 = 120
                temp6 = 60
                temp7 = 60
                temp4 = temp4(temp5, temp6, temp7)
                slots.slot_9 = temp4
                local Bp = {slots.slot_27, slots.slot_18}
                slots.slot_18 = Bp[1]
                slots.slot_27 = Bp[2]
            end
        end
        slots.slot_3 = slots.slot_9
        temp4 = slots.slot_3
        if temp4 then
            do
                local la = {slots.slot_17, slots.slot_14, slots.slot_27, slots.slot_23}
                slots.slot_14 = la[1]
                slots.slot_17 = la[2]
                slots.slot_23 = la[3]
                slots.slot_27 = la[4]
            end
        else
            local bS_ = {slots.slot_17, slots.slot_14, slots.slot_27, slots.slot_23, slots.slot_4}
            slots.slot_27 = bS_[1]
            slots.slot_17 = bS_[2]
            slots.slot_14 = bS_[3]
            slots.slot_4 = bS_[4]
            slots.slot_23 = bS_[5]
            do
                temp4 = Color3
                temp5 = "fromRGB"
                temp4 = temp4[temp5]
                temp5 = 0
                temp6 = 0
                temp7 = 0
                temp4 = temp4(temp5, temp6, temp7)
                slots.slot_3 = temp4
                local J6 = {slots.slot_27, slots.slot_14, slots.slot_4, slots.slot_23}
                slots.slot_14 = J6[1]
                slots.slot_23 = J6[2]
                slots.slot_27 = J6[3]
                slots.slot_4 = J6[4]
            end
        end
        do
            slots.slot_8 = slots.slot_3
            slots.slot_17.TextColor3 = slots.slot_8
            temp4 = slots.slot_17
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            local lw = {slots.slot_18, slots.slot_14, slots.slot_17, slots.slot_23, slots.slot_27, slots.slot_4}
            slots.slot_23 = lw[1]
            slots.slot_18 = lw[2]
            slots.slot_27 = lw[3]
            slots.slot_14 = lw[4]
            slots.slot_4 = lw[5]
            slots.slot_17 = lw[6]
            return
        end
    end
end

-- Обновляет сведения о dump.txt и запрос перезаписи.
refreshDumpStatus = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.dumpFileLength
    upvalues.capture_2 = parent_slots.slot_42
    upvalues.capture_3 = parent_slots.slot_43
    upvalues.capture_4 = parent_slots.formatByteCount
    upvalues.capture_5 = parent_slots.slot_44
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4
        local Mx = unpack
        temp1 = upvalues.capture_1.v
        temp1 = temp1()
        slots.slot_14 = temp1
        temp1 = slots.slot_14
        temp2 = 0
        temp1 = (temp1 > temp2)
        if temp1 then
            local jON = {slots.slot_9, slots.slot_13, slots.slot_3, slots.slot_7, slots.slot_12}
            slots.slot_3 = jON[1]
            slots.slot_7 = jON[2]
            slots.slot_12 = jON[3]
            slots.slot_13 = jON[4]
            slots.slot_9 = jON[5]
            temp1 = upvalues.capture_2.v
            slots.slot_2 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = nil
            temp2 = 175
            temp3 = 135
            temp4 = 55
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_16 = temp1
            slots.slot_2.BackgroundColor3 = slots.slot_16
            temp1 = upvalues.capture_3.v
            slots.slot_2 = temp1
            temp1 = "dump.txt \194\183 "
            temp2 = upvalues.capture_4.v
            temp3 = slots.slot_14
            temp2 = temp2(temp3)
            temp1 = (temp1 .. temp2)
            slots.slot_16 = temp1
            slots.slot_2.Text = slots.slot_16
            temp1 = upvalues.capture_3.v
            slots.slot_2 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = nil
            temp2 = 135
            temp3 = 105
            temp4 = 45
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_16 = temp1
            slots.slot_2.TextColor3 = slots.slot_16
            temp1 = upvalues.capture_5.v
            slots.slot_2 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = nil
            temp2 = 120
            temp3 = 60
            temp4 = 60
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_16 = temp1
            slots.slot_2.TextColor3 = slots.slot_16
            temp1 = upvalues.capture_5.v
            slots.slot_2 = temp1
            temp1 = true
            slots.slot_16 = temp1
            slots.slot_2.Visible = slots.slot_16
            do
                local lw = {slots.slot_3, slots.slot_0, slots.slot_7, slots.slot_12, slots.slot_9}
                slots.slot_0 = lw[1]
                slots.slot_9 = lw[2]
                slots.slot_3 = lw[3]
                slots.slot_7 = lw[4]
                slots.slot_12 = lw[5]
            end
        else
            local Bp = {slots.slot_9, slots.slot_0, slots.slot_3}
            slots.slot_3 = Bp[1]
            slots.slot_9 = Bp[2]
            slots.slot_0 = Bp[3]
            do
                temp1 = upvalues.capture_2.v
                slots.slot_2 = temp1
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = nil
                temp2 = 40
                temp3 = 40
                temp4 = 60
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_16 = temp1
                slots.slot_2.BackgroundColor3 = slots.slot_16
                temp1 = upvalues.capture_3.v
                slots.slot_2 = temp1
                slots.slot_16 = "no previous dump"
                slots.slot_2.Text = slots.slot_16
                temp1 = upvalues.capture_3.v
                slots.slot_2 = temp1
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = nil
                temp2 = 45
                temp3 = 45
                temp4 = 65
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_16 = temp1
                slots.slot_2.TextColor3 = slots.slot_16
                temp1 = upvalues.capture_5.v
                slots.slot_2 = temp1
                temp1 = false
                slots.slot_16 = temp1
                slots.slot_2.Visible = slots.slot_16
                local UBR = {slots.slot_3, slots.slot_13, slots.slot_0, slots.slot_7}
                slots.slot_0 = UBR[1]
                slots.slot_3 = UBR[2]
                slots.slot_7 = UBR[3]
                slots.slot_13 = UBR[4]
            end
        end
        return
    end
end

-- Очищает dump.txt и обновляет интерфейс.
clearDumpFile = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_45
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4
        local la = unpack
        do
            temp1 = writefile
            temp2 = "dump.txt"
            temp3 = ""
            temp1(temp2, temp3)
            temp1 = upvalues.capture_1.v
            temp1()
            temp1 = Notify
            temp2 = "cleared"
            temp3 = "dump.txt wiped"
            temp4 = false
            temp1(temp2, temp3, temp4)
            local ZO = {slots.slot_13, slots.slot_2, slots.slot_8, slots.slot_16, slots.slot_7}
            slots.slot_16 = ZO[1]
            slots.slot_13 = ZO[2]
            slots.slot_2 = ZO[3]
            slots.slot_7 = ZO[4]
            slots.slot_8 = ZO[5]
            return
        end
    end
end

-- Показывает и убирает уведомление.
showNotification = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.screenGui
    upvalues.capture_2 = parent_slots.tweenService
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7, temp8
        local QjS = unpack
        slots.slot_21, slots.slot_20, slots.slot_8 = ...
        slots.slot_3 = {v = slots.slot_3}
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = upvalues.capture_1.v
        temp1 = temp1(temp2, temp3)
        slots.slot_3 = {v = nil}
        slots.slot_3.v = temp1
        slots.slot_32 = slots.slot_3.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 270
        temp4 = 0
        temp5 = 54
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_1 = temp1
        slots.slot_32.Size = slots.slot_1
        slots.slot_32 = slots.slot_3.v
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 1
        temp3 = 10
        temp4 = 1
        slots.slot_1 = 70
        slots.slot_1 = (-slots.slot_1)
        temp5 = slots.slot_1
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_1 = temp1
        slots.slot_32.Position = slots.slot_1
        slots.slot_32 = slots.slot_3.v
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 13
        temp3 = 13
        temp4 = 18
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_1 = temp1
        slots.slot_32.BackgroundColor3 = slots.slot_1
        slots.slot_32 = slots.slot_3.v
        slots.slot_1 = 0
        slots.slot_32.BorderSizePixel = slots.slot_1
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UICorner"
        temp3 = slots.slot_3.v
        temp1 = temp1(temp2, temp3)
        slots.slot_32 = temp1
        temp1 = UDim
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 6
        temp1 = temp1(temp2, temp3)
        slots.slot_1 = temp1
        slots.slot_32.CornerRadius = slots.slot_1
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "UIStroke"
        temp3 = slots.slot_3.v
        temp1 = temp1(temp2, temp3)
        slots.slot_11 = temp1
        slots.slot_32 = slots.slot_11
        temp1 = Color3
        temp2 = "fromRGB"
        temp1 = temp1[temp2]
        temp2 = 28
        temp3 = 28
        temp4 = 40
        temp1 = temp1(temp2, temp3, temp4)
        slots.slot_1 = temp1
        slots.slot_32.Color = slots.slot_1
        slots.slot_32 = slots.slot_11
        slots.slot_1 = 1
        slots.slot_32.Thickness = slots.slot_1
        temp1 = Instance
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = "Frame"
        temp3 = slots.slot_3.v
        temp1 = temp1(temp2, temp3)
        slots.slot_15 = temp1
        slots.slot_32 = slots.slot_15
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 2
        temp4 = 1
        slots.slot_1 = 14
        slots.slot_1 = (-slots.slot_1)
        temp5 = slots.slot_1
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_1 = temp1
        slots.slot_32.Size = slots.slot_1
        slots.slot_32 = slots.slot_15
        temp1 = UDim2
        temp2 = "new"
        temp1 = temp1[temp2]
        temp2 = 0
        temp3 = 1
        temp4 = 0
        temp5 = 7
        temp1 = temp1(temp2, temp3, temp4, temp5)
        slots.slot_1 = temp1
        slots.slot_32.Position = slots.slot_1
        slots.slot_32 = slots.slot_15
        slots.slot_12 = slots.slot_8
        if not slots.slot_12 then
            local yv = {slots.slot_29, slots.slot_15, slots.slot_18, slots.slot_16}
            slots.slot_15 = yv[1]
            slots.slot_16 = yv[2]
            slots.slot_29 = yv[3]
            slots.slot_18 = yv[4]
        else
            local ur = {slots.slot_15, slots.slot_6, slots.slot_18, slots.slot_28}
            slots.slot_6 = ur[1]
            slots.slot_15 = ur[2]
            slots.slot_28 = ur[3]
            slots.slot_18 = ur[4]
            do
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = 180
                temp3 = 55
                temp4 = 55
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_12 = temp1
                local bS_ = {slots.slot_29, slots.slot_6, slots.slot_15, slots.slot_28, slots.slot_16, slots.slot_18}
                slots.slot_15 = bS_[1]
                slots.slot_16 = bS_[2]
                slots.slot_6 = bS_[3]
                slots.slot_29 = bS_[4]
                slots.slot_18 = bS_[5]
                slots.slot_28 = bS_[6]
            end
        end
        slots.slot_1 = slots.slot_12
        temp1 = slots.slot_1
        if temp1 then
            do
                local lw = {slots.slot_15, slots.slot_6, slots.slot_29, slots.slot_18, slots.slot_28}
                slots.slot_29 = lw[1]
                slots.slot_18 = lw[2]
                slots.slot_6 = lw[3]
                slots.slot_28 = lw[4]
                slots.slot_15 = lw[5]
            end
        else
            local UBR = {slots.slot_15, slots.slot_16, slots.slot_6, slots.slot_18, slots.slot_28}
            slots.slot_28 = UBR[1]
            slots.slot_15 = UBR[2]
            slots.slot_16 = UBR[3]
            slots.slot_6 = UBR[4]
            slots.slot_18 = UBR[5]
            do
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = 100
                temp3 = 108
                temp4 = 210
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_1 = temp1
                local QjS = {slots.slot_28, slots.slot_15, slots.slot_16, slots.slot_29, slots.slot_6, slots.slot_18}
                slots.slot_29 = QjS[1]
                slots.slot_16 = QjS[2]
                slots.slot_18 = QjS[3]
                slots.slot_6 = QjS[4]
                slots.slot_28 = QjS[5]
                slots.slot_15 = QjS[6]
            end
        end
        do
            slots.slot_1 = slots.slot_1
            slots.slot_32.BackgroundColor3 = slots.slot_1
            slots.slot_32 = slots.slot_16
            slots.slot_1 = 0
            slots.slot_32.BorderSizePixel = slots.slot_1
            temp1 = Instance
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = "UICorner"
            temp3 = slots.slot_16
            temp1 = temp1(temp2, temp3)
            slots.slot_32 = temp1
            temp1 = UDim
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = 0
            temp3 = 2
            temp1 = temp1(temp2, temp3)
            slots.slot_1 = temp1
            slots.slot_32.CornerRadius = slots.slot_1
            temp1 = Instance
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = "TextLabel"
            temp3 = slots.slot_3.v
            temp1 = temp1(temp2, temp3)
            slots.slot_7 = temp1
            slots.slot_32 = slots.slot_7
            temp1 = UDim2
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = 1
            slots.slot_1 = 20
            slots.slot_1 = (-slots.slot_1)
            temp3 = slots.slot_1
            temp4 = 0
            temp5 = 18
            temp1 = temp1(temp2, temp3, temp4, temp5)
            slots.slot_1 = temp1
            slots.slot_32.Size = slots.slot_1
            slots.slot_32 = slots.slot_7
            temp1 = UDim2
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = 0
            temp3 = 14
            temp4 = 0
            temp5 = 9
            temp1 = temp1(temp2, temp3, temp4, temp5)
            slots.slot_1 = temp1
            slots.slot_32.Position = slots.slot_1
            slots.slot_32 = slots.slot_7
            slots.slot_1 = 1
            slots.slot_32.BackgroundTransparency = slots.slot_1
            slots.slot_32 = slots.slot_7
            slots.slot_1 = slots.slot_21
            slots.slot_32.Text = slots.slot_1
            slots.slot_32 = slots.slot_7
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = 190
            temp3 = 190
            temp4 = 210
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_1 = temp1
            slots.slot_32.TextColor3 = slots.slot_1
            slots.slot_32 = slots.slot_7
            slots.slot_1 = 12
            slots.slot_32.TextSize = slots.slot_1
            slots.slot_32 = slots.slot_7
            temp1 = Enum
            temp2 = "Font"
            temp1 = temp1[temp2]
            temp2 = "GothamMedium"
            temp1 = temp1[temp2]
            slots.slot_1 = temp1
            slots.slot_32.Font = slots.slot_1
            slots.slot_32 = slots.slot_7
            temp1 = Enum
            temp2 = "TextXAlignment"
            temp1 = temp1[temp2]
            temp2 = "Left"
            temp1 = temp1[temp2]
            slots.slot_1 = temp1
            slots.slot_32.TextXAlignment = slots.slot_1
            temp1 = Instance
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = "TextLabel"
            temp3 = slots.slot_3.v
            temp1 = temp1(temp2, temp3)
            slots.slot_5 = temp1
            slots.slot_32 = slots.slot_5
            temp1 = UDim2
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = 1
            slots.slot_1 = 20
            slots.slot_1 = (-slots.slot_1)
            temp3 = slots.slot_1
            temp4 = 0
            temp5 = 14
            temp1 = temp1(temp2, temp3, temp4, temp5)
            slots.slot_1 = temp1
            slots.slot_32.Size = slots.slot_1
            slots.slot_32 = slots.slot_5
            temp1 = UDim2
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = 0
            temp3 = 14
            temp4 = 0
            temp5 = 30
            temp1 = temp1(temp2, temp3, temp4, temp5)
            slots.slot_1 = temp1
            slots.slot_32.Position = slots.slot_1
            slots.slot_32 = slots.slot_5
            slots.slot_1 = 1
            slots.slot_32.BackgroundTransparency = slots.slot_1
            slots.slot_32 = slots.slot_5
            slots.slot_1 = slots.slot_20
            slots.slot_32.Text = slots.slot_1
            slots.slot_32 = slots.slot_5
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = 75
            temp3 = 75
            temp4 = 100
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_1 = temp1
            slots.slot_32.TextColor3 = slots.slot_1
            slots.slot_32 = slots.slot_5
            slots.slot_1 = 10
            slots.slot_32.TextSize = slots.slot_1
            slots.slot_32 = slots.slot_5
            temp1 = Enum
            temp2 = "Font"
            temp1 = temp1[temp2]
            temp2 = "Gotham"
            temp1 = temp1[temp2]
            slots.slot_1 = temp1
            slots.slot_32.Font = slots.slot_1
            slots.slot_32 = slots.slot_5
            temp1 = Enum
            temp2 = "TextXAlignment"
            temp1 = temp1[temp2]
            temp2 = "Left"
            temp1 = temp1[temp2]
            slots.slot_1 = temp1
            slots.slot_32.TextXAlignment = slots.slot_1
            temp1 = upvalues.capture_2.v
            temp2 = slots.slot_3.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.28
            temp5 = Enum
            temp6 = "EasingStyle"
            temp5 = temp5[temp6]
            temp6 = "Quart"
            temp5 = temp5[temp6]
            temp6 = Enum
            temp7 = "EasingDirection"
            temp6 = temp6[temp7]
            temp7 = "Out"
            temp6 = temp6[temp7]
            temp3 = temp3(temp4, temp5, temp6)
            slots.slot_32 = {}
            temp4 = UDim2
            temp5 = "new"
            temp4 = temp4[temp5]
            temp5 = 1
            slots.slot_12 = 284
            slots.slot_12 = (-slots.slot_12)
            temp6 = slots.slot_12
            temp7 = 1
            slots.slot_12 = 70
            slots.slot_12 = (-slots.slot_12)
            temp8 = slots.slot_12
            temp4 = temp4(temp5, temp6, temp7, temp8)
            slots.slot_1 = temp4
            slots.slot_32.Position = slots.slot_1
            temp4 = slots.slot_32
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            temp1 = task
            temp2 = "delay"
            temp1 = temp1[temp2]
            temp2 = 4
            slots.slot_32 = dismissNotification(slots, upvalues)
            temp3 = slots.slot_32
            temp1(temp2, temp3)
            local J6 = {slots.slot_29, slots.slot_16, slots.slot_6, slots.slot_15}
            slots.slot_6 = J6[1]
            slots.slot_15 = J6[2]
            slots.slot_16 = J6[3]
            slots.slot_29 = J6[4]
            return
        end
    end
end

-- Запоминает начальное положение курсора.
beginWindowDrag = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_46
    upvalues.capture_2 = parent_slots.slot_48
    upvalues.capture_3 = parent_slots.slot_49
    upvalues.capture_4 = parent_slots.window
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3
        local Mx = unpack
        slots.slot_5 = ...
        temp1 = slots.slot_5
        temp2 = "UserInputType"
        temp1 = temp1[temp2]
        temp2 = Enum
        temp3 = "UserInputType"
        temp2 = temp2[temp3]
        temp3 = "MouseButton1"
        temp2 = temp2[temp3]
        temp1 = (temp1 == temp2)
        if temp1 then
            local iCV = {slots.slot_7, slots.slot_8, slots.slot_5}
            slots.slot_5 = iCV[1]
            slots.slot_7 = iCV[2]
            slots.slot_8 = iCV[3]
            temp1 = true
            upvalues.capture_1.v = temp1
            temp1 = slots.slot_8
            temp2 = "Position"
            temp1 = temp1[temp2]
            upvalues.capture_2.v = temp1
            temp1 = upvalues.capture_4.v
            temp2 = "Position"
            temp1 = temp1[temp2]
            upvalues.capture_3.v = temp1
            do
                local yv = {slots.slot_5, slots.slot_7, slots.slot_4, slots.slot_8, slots.slot_3}
                slots.slot_4 = yv[1]
                slots.slot_8 = yv[2]
                slots.slot_7 = yv[3]
                slots.slot_3 = yv[4]
                slots.slot_5 = yv[5]
            end
        else
            local jON = {slots.slot_7, slots.slot_4, slots.slot_5, slots.slot_3}
            slots.slot_4 = jON[1]
            slots.slot_7 = jON[2]
            slots.slot_3 = jON[3]
            slots.slot_5 = jON[4]
        end
        return
    end
end

-- Отслеживает перемещение окна.
trackWindowDrag = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_47
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3
        local XEx = unpack
        slots.slot_14 = ...
        temp1 = slots.slot_14
        temp2 = "UserInputType"
        temp1 = temp1[temp2]
        temp2 = Enum
        temp3 = "UserInputType"
        temp2 = temp2[temp3]
        temp3 = "MouseMovement"
        temp2 = temp2[temp3]
        temp1 = (temp1 == temp2)
        if not temp1 then
            local Hu = {slots.slot_14, slots.slot_10, slots.slot_2, slots.slot_19, slots.slot_8}
            slots.slot_10 = Hu[1]
            slots.slot_19 = Hu[2]
            slots.slot_8 = Hu[3]
            slots.slot_2 = Hu[4]
            slots.slot_14 = Hu[5]
        else
            local la = {slots.slot_14, slots.slot_10, slots.slot_18, slots.slot_2, slots.slot_19, slots.slot_8}
            slots.slot_19 = la[1]
            slots.slot_2 = la[2]
            slots.slot_14 = la[3]
            slots.slot_8 = la[4]
            slots.slot_18 = la[5]
            slots.slot_10 = la[6]
            temp1 = slots.slot_19
            upvalues.capture_1.v = temp1
            do
                local Mx = {slots.slot_19, slots.slot_2, slots.slot_14, slots.slot_18, slots.slot_10}
                slots.slot_10 = Mx[1]
                slots.slot_19 = Mx[2]
                slots.slot_18 = Mx[3]
                slots.slot_2 = Mx[4]
                slots.slot_14 = Mx[5]
            end
        end
        return
    end
end

-- Сдвигает окно на перемещение курсора.
moveWindowByPointer = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_47
    upvalues.capture_2 = parent_slots.slot_46
    upvalues.capture_3 = parent_slots.slot_48
    upvalues.capture_4 = parent_slots.window
    upvalues.capture_5 = parent_slots.slot_49
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local yv = unpack
        slots.slot_3 = ...
        temp1 = slots.slot_3
        temp2 = upvalues.capture_1.v
        temp1 = (temp1 == temp2)
        slots.slot_12 = temp1
        if slots.slot_12 then
            local jON = {slots.slot_1, slots.slot_7, slots.slot_13, slots.slot_4, slots.slot_3}
            slots.slot_3 = jON[1]
            slots.slot_4 = jON[2]
            slots.slot_1 = jON[3]
            slots.slot_13 = jON[4]
            slots.slot_7 = jON[5]
            do
                temp1 = upvalues.capture_2.v
                slots.slot_12 = temp1
                local u8Z = {slots.slot_3, slots.slot_10, slots.slot_4, slots.slot_1, slots.slot_13, slots.slot_7}
                slots.slot_10 = u8Z[1]
                slots.slot_13 = u8Z[2]
                slots.slot_3 = u8Z[3]
                slots.slot_7 = u8Z[4]
                slots.slot_4 = u8Z[5]
                slots.slot_1 = u8Z[6]
            end
        else
            do
                local iCV = {slots.slot_1, slots.slot_10, slots.slot_7, slots.slot_13, slots.slot_3}
                slots.slot_10 = iCV[1]
                slots.slot_13 = iCV[2]
                slots.slot_3 = iCV[3]
                slots.slot_7 = iCV[4]
                slots.slot_1 = iCV[5]
            end
        end
        temp1 = slots.slot_12
        if temp1 then
            local XEx = {slots.slot_10, slots.slot_13, slots.slot_7, slots.slot_4, slots.slot_1}
            slots.slot_1 = XEx[1]
            slots.slot_10 = XEx[2]
            slots.slot_4 = XEx[3]
            slots.slot_7 = XEx[4]
            slots.slot_13 = XEx[5]
            temp1 = slots.slot_13
            temp2 = "Position"
            temp1 = temp1[temp2]
            temp2 = upvalues.capture_3.v
            temp1 = (temp1 - temp2)
            slots.slot_0 = temp1
            temp1 = upvalues.capture_4.v
            slots.slot_12 = temp1
            temp1 = UDim2
            temp2 = "new"
            temp1 = temp1[temp2]
            temp2 = upvalues.capture_5.v
            temp3 = "X"
            temp2 = temp2[temp3]
            temp3 = "Scale"
            temp2 = temp2[temp3]
            temp3 = upvalues.capture_5.v
            temp4 = "X"
            temp3 = temp3[temp4]
            temp4 = "Offset"
            temp3 = temp3[temp4]
            temp4 = slots.slot_0
            temp5 = "X"
            temp4 = temp4[temp5]
            temp3 = (temp3 + temp4)
            temp4 = upvalues.capture_5.v
            temp5 = "Y"
            temp4 = temp4[temp5]
            temp5 = "Scale"
            temp4 = temp4[temp5]
            temp5 = upvalues.capture_5.v
            temp6 = "Y"
            temp5 = temp5[temp6]
            temp6 = "Offset"
            temp5 = temp5[temp6]
            temp6 = slots.slot_0
            temp7 = "Y"
            temp6 = temp6[temp7]
            temp5 = (temp5 + temp6)
            temp1 = temp1(temp2, temp3, temp4, temp5)
            slots.slot_8 = temp1
            slots.slot_12.Position = slots.slot_8
            do
                local ZO = {slots.slot_1, slots.slot_10, slots.slot_3, slots.slot_4, slots.slot_7, slots.slot_13}
                slots.slot_3 = ZO[1]
                slots.slot_13 = ZO[2]
                slots.slot_10 = ZO[3]
                slots.slot_7 = ZO[4]
                slots.slot_4 = ZO[5]
                slots.slot_1 = ZO[6]
            end
        else
            local UBR = {slots.slot_10, slots.slot_3}
            slots.slot_3 = UBR[1]
            slots.slot_10 = UBR[2]
        end
        return
    end
end

-- Завершает перетаскивание окна.
endWindowDrag = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_46
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3
        local QjS = unpack
        slots.slot_0 = ...
        temp1 = slots.slot_0
        temp2 = "UserInputType"
        temp1 = temp1[temp2]
        temp2 = nil
        temp2 = Enum
        temp3 = "UserInputType"
        temp2 = temp2[temp3]
        temp3 = nil
        temp3 = "MouseButton1"
        temp2 = temp2[temp3]
        temp3 = nil
        temp1 = (temp1 == temp2)
        if temp1 then
            do
                local iCV = {slots.slot_2, slots.slot_7, slots.slot_4, slots.slot_1, slots.slot_3}
                slots.slot_3 = iCV[1]
                slots.slot_1 = iCV[2]
                slots.slot_2 = iCV[3]
                slots.slot_4 = iCV[4]
                slots.slot_7 = iCV[5]
                temp1 = false
                upvalues.capture_1.v = temp1
                do
                    local UBR = {slots.slot_3, slots.slot_1, slots.slot_0, slots.slot_2, slots.slot_4, slots.slot_7}
                    slots.slot_0 = UBR[1]
                    slots.slot_7 = UBR[2]
                    slots.slot_1 = UBR[3]
                    slots.slot_4 = UBR[4]
                    slots.slot_2 = UBR[5]
                    slots.slot_3 = UBR[6]
                end
            end
        else
            local jON = {slots.slot_2, slots.slot_0, slots.slot_1}
            slots.slot_0 = jON[1]
            slots.slot_1 = jON[2]
            slots.slot_2 = jON[3]
        end
        return
    end
end

-- Запускает обновление счётчика перехватов.
scheduleCaptureRefresh = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_32
    upvalues.capture_2 = parent_slots.tweenService
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2
        local Hu = unpack
        do
            temp1 = task
            temp2 = "spawn"
            temp1 = temp1[temp2]
            slots.slot_3 = animateCaptureIndicator(slots, upvalues)
            temp2 = slots.slot_3
            temp1(temp2)
            local bS_ = {slots.slot_0, slots.slot_5, slots.slot_12, slots.slot_11, slots.slot_9, slots.slot_10}
            slots.slot_10 = bS_[1]
            slots.slot_11 = bS_[2]
            slots.slot_0 = bS_[3]
            slots.slot_12 = bS_[4]
            slots.slot_5 = bS_[5]
            slots.slot_9 = bS_[6]
            return
        end
    end
end

-- Восстанавливает loadstring и показывает итог.
stopCapture = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_50
    upvalues.capture_2 = parent_slots.slot_32
    upvalues.capture_3 = parent_slots.slot_14
    upvalues.capture_4 = parent_slots.slot_33
    upvalues.capture_5 = parent_slots.slot_51
    upvalues.capture_6 = parent_slots.slot_36
    upvalues.capture_7 = parent_slots.slot_38
    upvalues.capture_8 = parent_slots.slot_35
    upvalues.capture_9 = parent_slots.slot_34
    upvalues.capture_10 = parent_slots.slot_30
    upvalues.capture_11 = parent_slots.slot_31
    upvalues.capture_12 = parent_slots.slot_20
    upvalues.capture_13 = parent_slots.slot_21
    upvalues.capture_14 = parent_slots.tweenService
    upvalues.capture_15 = parent_slots.window
    upvalues.capture_16 = parent_slots.tweenInfo
    upvalues.capture_17 = parent_slots.slot_40
    upvalues.capture_18 = parent_slots.slot_41
    upvalues.capture_19 = parent_slots.slot_45
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7, temp8
        local jON = unpack
        temp1 = upvalues.capture_1.v
        slots.slot_0 = temp1
        slots.slot_0 = not slots.slot_0
        temp1 = slots.slot_0
        if temp1 then
            local Hu = {slots.slot_9, slots.slot_3, slots.slot_6, slots.slot_0, slots.slot_23, slots.slot_10}
            slots.slot_3 = Hu[1]
            slots.slot_23 = Hu[2]
            slots.slot_0 = Hu[3]
            slots.slot_10 = Hu[4]
            slots.slot_6 = Hu[5]
            slots.slot_9 = Hu[6]
            return
        else
            local XEx = {slots.slot_3, slots.slot_0, slots.slot_10}
            slots.slot_10 = XEx[1]
            slots.slot_3 = XEx[2]
            slots.slot_0 = XEx[3]
            temp1 = false
            upvalues.capture_1.v = temp1
            temp1 = getgenv
            temp1 = temp1()
            temp2 = "__cload"
            temp1 = temp1[temp2]
            if not temp1 then
                local bS_ = {slots.slot_9, slots.slot_10, slots.slot_6, slots.slot_3, slots.slot_23}
                slots.slot_6 = bS_[1]
                slots.slot_23 = bS_[2]
                slots.slot_3 = bS_[3]
                slots.slot_9 = bS_[4]
                slots.slot_10 = bS_[5]
            else
                local u8Z = {slots.slot_9, slots.slot_6, slots.slot_3, slots.slot_23, slots.slot_0}
                slots.slot_6 = u8Z[1]
                slots.slot_9 = u8Z[2]
                slots.slot_23 = u8Z[3]
                slots.slot_0 = u8Z[4]
                slots.slot_3 = u8Z[5]
                temp1 = getgenv
                temp1 = temp1()
                slots.slot_23 = temp1
                temp1 = getgenv
                temp1 = temp1()
                temp2 = "__cload"
                temp1 = temp1[temp2]
                slots.slot_8 = temp1
                slots.slot_23.loadstring = slots.slot_8
                temp1 = getgenv
                temp1 = temp1()
                slots.slot_23 = temp1
                temp1 = nil
                slots.slot_8 = temp1
                slots.slot_23.__cload = slots.slot_8
                do
                    local QjS = {slots.slot_10, slots.slot_9, slots.slot_23, slots.slot_0, slots.slot_3}
                    slots.slot_23 = QjS[1]
                    slots.slot_3 = QjS[2]
                    slots.slot_9 = QjS[3]
                    slots.slot_10 = QjS[4]
                    slots.slot_0 = QjS[5]
                end
            end
            temp1 = isfunctionhooked
            slots.slot_9 = temp1
            temp1 = slots.slot_9
            if temp1 then
                local bS_ = {slots.slot_6, slots.slot_23, slots.slot_3, slots.slot_9, slots.slot_10, slots.slot_0}
                slots.slot_10 = bS_[1]
                slots.slot_0 = bS_[2]
                slots.slot_23 = bS_[3]
                slots.slot_3 = bS_[4]
                slots.slot_6 = bS_[5]
                slots.slot_9 = bS_[6]
                do
                    temp1 = isfunctionhooked
                    temp2 = loadstring
                    temp1 = temp1(temp2)
                    slots.slot_3 = temp1
                    local ZO = {slots.slot_10, slots.slot_0, slots.slot_6, slots.slot_9}
                    slots.slot_9 = ZO[1]
                    slots.slot_6 = ZO[2]
                    slots.slot_0 = ZO[3]
                    slots.slot_10 = ZO[4]
                end
            else
                local la = {slots.slot_6, slots.slot_23, slots.slot_3, slots.slot_9, slots.slot_10, slots.slot_0}
                slots.slot_9 = la[1]
                slots.slot_6 = la[2]
                slots.slot_23 = la[3]
                slots.slot_3 = la[4]
                slots.slot_0 = la[5]
                slots.slot_10 = la[6]
            end
            temp1 = slots.slot_3
            if temp1 then
                local XEx = {slots.slot_9, slots.slot_6, slots.slot_23, slots.slot_3, slots.slot_0}
                slots.slot_23 = XEx[1]
                slots.slot_3 = XEx[2]
                slots.slot_0 = XEx[3]
                slots.slot_6 = XEx[4]
                slots.slot_9 = XEx[5]
                temp1 = restorefunction
                temp2 = loadstring
                temp1(temp2)
                do
                    local ZO = {slots.slot_23, slots.slot_3, slots.slot_6, slots.slot_9, slots.slot_10}
                    slots.slot_9 = ZO[1]
                    slots.slot_23 = ZO[2]
                    slots.slot_10 = ZO[3]
                    slots.slot_6 = ZO[4]
                    slots.slot_3 = ZO[5]
                end
            else
                local UBR = {slots.slot_6, slots.slot_23, slots.slot_3, slots.slot_0, slots.slot_10}
                slots.slot_23 = UBR[1]
                slots.slot_0 = UBR[2]
                slots.slot_10 = UBR[3]
                slots.slot_6 = UBR[4]
                slots.slot_3 = UBR[5]
            end
            do
                temp1 = upvalues.capture_2.v
                slots.slot_10 = temp1
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = 55
                temp3 = 55
                temp4 = 75
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_8 = temp1
                slots.slot_10.BackgroundColor3 = slots.slot_8
                temp1 = upvalues.capture_3.v
                slots.slot_10 = temp1
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = 55
                temp3 = 55
                temp4 = 75
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_8 = temp1
                slots.slot_10.BackgroundColor3 = slots.slot_8
                temp1 = upvalues.capture_4.v
                slots.slot_10 = temp1
                temp1 = "stopped \194\183 "
                temp2 = upvalues.capture_5.v
                temp3 = " capture(s)"
                temp2 = (temp2 .. temp3)
                temp1 = (temp1 .. temp2)
                slots.slot_8 = temp1
                slots.slot_10.Text = slots.slot_8
                temp1 = upvalues.capture_4.v
                slots.slot_10 = temp1
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = 75
                temp3 = 75
                temp4 = 100
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_8 = temp1
                slots.slot_10.TextColor3 = slots.slot_8
                temp1 = upvalues.capture_6.v
                slots.slot_10 = temp1
                temp1 = false
                slots.slot_8 = temp1
                slots.slot_10.Visible = slots.slot_8
                temp1 = upvalues.capture_7.v
                slots.slot_10 = temp1
                temp1 = false
                slots.slot_8 = temp1
                slots.slot_10.Visible = slots.slot_8
                temp1 = upvalues.capture_8.v
                slots.slot_10 = temp1
                temp1 = false
                slots.slot_8 = temp1
                slots.slot_10.Visible = slots.slot_8
                temp1 = upvalues.capture_9.v
                slots.slot_10 = temp1
                temp1 = false
                slots.slot_8 = temp1
                slots.slot_10.Visible = slots.slot_8
                temp1 = upvalues.capture_10.v
                slots.slot_10 = temp1
                temp1 = false
                slots.slot_8 = temp1
                slots.slot_10.Visible = slots.slot_8
                temp1 = upvalues.capture_11.v
                slots.slot_10 = temp1
                temp1 = false
                slots.slot_8 = temp1
                slots.slot_10.Visible = slots.slot_8
                temp1 = upvalues.capture_12.v
                slots.slot_10 = temp1
                slots.slot_8 = "hook"
                slots.slot_10.Text = slots.slot_8
                temp1 = upvalues.capture_12.v
                slots.slot_10 = temp1
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = 18
                temp3 = 18
                temp4 = 28
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_8 = temp1
                slots.slot_10.BackgroundColor3 = slots.slot_8
                temp1 = upvalues.capture_13.v
                slots.slot_10 = temp1
                temp1 = Color3
                temp2 = "fromRGB"
                temp1 = temp1[temp2]
                temp2 = 50
                temp3 = 54
                temp4 = 115
                temp1 = temp1(temp2, temp3, temp4)
                slots.slot_8 = temp1
                slots.slot_10.Color = slots.slot_8
                temp1 = upvalues.capture_14.v
                temp2 = upvalues.capture_15.v
                temp3 = upvalues.capture_16.v
                slots.slot_10 = {}
                temp4 = UDim2
                temp5 = "new"
                temp4 = temp4[temp5]
                temp5 = 0
                temp6 = 400
                temp7 = 0
                temp8 = 155
                temp4 = temp4(temp5, temp6, temp7, temp8)
                slots.slot_8 = temp4
                slots.slot_10.Size = slots.slot_8
                temp4 = slots.slot_10
                temp1 = temp1.Create(temp1, temp2, temp3, temp4)
                temp1.Play(temp1)
                temp1 = upvalues.capture_14.v
                temp2 = upvalues.capture_17.v
                temp3 = upvalues.capture_16.v
                slots.slot_10 = {}
                temp4 = UDim2
                temp5 = "new"
                temp4 = temp4[temp5]
                temp5 = 0
                temp6 = 12
                temp7 = 0
                temp8 = 133
                temp4 = temp4(temp5, temp6, temp7, temp8)
                slots.slot_8 = temp4
                slots.slot_10.Position = slots.slot_8
                temp4 = slots.slot_10
                temp1 = temp1.Create(temp1, temp2, temp3, temp4)
                temp1.Play(temp1)
                temp1 = upvalues.capture_14.v
                temp2 = upvalues.capture_18.v
                temp3 = upvalues.capture_16.v
                slots.slot_10 = {}
                temp4 = UDim2
                temp5 = "new"
                temp4 = temp4[temp5]
                temp5 = 0
                temp6 = 12
                temp7 = 0
                temp8 = 137
                temp4 = temp4(temp5, temp6, temp7, temp8)
                slots.slot_8 = temp4
                slots.slot_10.Position = slots.slot_8
                temp4 = slots.slot_10
                temp1 = temp1.Create(temp1, temp2, temp3, temp4)
                temp1.Play(temp1)
                temp1 = upvalues.capture_19.v
                temp1()
                temp1 = Notify
                temp2 = "done"
                temp3 = upvalues.capture_5.v
                temp4 = " capture(s) written to dump.txt"
                temp3 = (temp3 .. temp4)
                temp4 = false
                temp1(temp2, temp3, temp4)
                local yv = {slots.slot_9, slots.slot_23, slots.slot_0, slots.slot_6, slots.slot_3}
                slots.slot_3 = yv[1]
                slots.slot_0 = yv[2]
                slots.slot_23 = yv[3]
                slots.slot_9 = yv[4]
                slots.slot_6 = yv[5]
                return
            end
        end
    end
end

-- Обновляет статус после перехвата.
finishCaptureStatus = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_33
    upvalues.capture_2 = parent_slots.slot_50
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3
        local QjS = unpack
        do
            temp1 = upvalues.capture_1.v
            slots.slot_23 = temp1
            slots.slot_4 = "still watching..."
            slots.slot_23.Text = slots.slot_4
            temp1 = task
            temp2 = "delay"
            temp1 = temp1[temp2]
            temp2 = nil
            temp2 = 2
            slots.slot_23 = setCaptureStatus(slots, upvalues)
            temp3 = slots.slot_23
            temp1(temp2, temp3)
            local jON = {slots.slot_3, slots.slot_11, slots.slot_18, slots.slot_8, slots.slot_25, slots.slot_16}
            slots.slot_16 = jON[1]
            slots.slot_8 = jON[2]
            slots.slot_25 = jON[3]
            slots.slot_18 = jON[4]
            slots.slot_11 = jON[5]
            slots.slot_3 = jON[6]
            return
        end
    end
end

-- Подготавливает dump.txt и устанавливает обёртку loadstring.
startCapture = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_51
    upvalues.capture_2 = parent_slots.slot_34
    upvalues.capture_3 = parent_slots.slot_50
    upvalues.capture_4 = parent_slots.slot_14
    upvalues.capture_5 = parent_slots.slot_32
    upvalues.capture_6 = parent_slots.slot_33
    upvalues.capture_7 = parent_slots.slot_30
    upvalues.capture_8 = parent_slots.slot_31
    upvalues.capture_9 = parent_slots.slot_35
    upvalues.capture_10 = parent_slots.slot_36
    upvalues.capture_11 = parent_slots.slot_38
    upvalues.capture_12 = parent_slots.tweenService
    upvalues.capture_13 = parent_slots.window
    upvalues.capture_14 = parent_slots.tweenInfo
    upvalues.capture_15 = parent_slots.slot_40
    upvalues.capture_16 = parent_slots.slot_41
    upvalues.capture_17 = parent_slots.slot_20
    upvalues.capture_18 = parent_slots.slot_21
    upvalues.capture_19 = parent_slots.slot_52
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7, temp8
        local ur = unpack
        slots.slot_0, slots.slot_29 = ...
        slots.slot_0 = {v = slots.slot_0}
        slots.slot_4 = {v = slots.slot_4}
        temp1 = 0
        upvalues.capture_1.v = temp1
        temp1 = upvalues.capture_2.v
        slots.slot_5 = temp1
        slots.slot_2 = "0 captures"
        slots.slot_5.Text = slots.slot_2
        temp1 = slots.slot_29
        if temp1 then
            local u8Z = {slots.slot_9, slots.slot_12, slots.slot_25, slots.slot_1, slots.slot_28}
            slots.slot_25 = u8Z[1]
            slots.slot_1 = u8Z[2]
            slots.slot_9 = u8Z[3]
            slots.slot_28 = u8Z[4]
            slots.slot_12 = u8Z[5]
            temp1 = writefile
            temp2 = "dump.txt"
            temp3 = "-- dump | "
            temp4 = slots.slot_0.v
            temp5 = "\n"
            temp4 = (temp4 .. temp5)
            temp3 = (temp3 .. temp4)
            temp1(temp2, temp3)
            do
                local Hu = {slots.slot_5, slots.slot_25, slots.slot_1, slots.slot_9, slots.slot_12}
                slots.slot_9 = Hu[1]
                slots.slot_1 = Hu[2]
                slots.slot_25 = Hu[3]
                slots.slot_12 = Hu[4]
                slots.slot_5 = Hu[5]
            end
        else
            do
                local bS_ = {slots.slot_5, slots.slot_9, slots.slot_12, slots.slot_25, slots.slot_1, slots.slot_28}
                slots.slot_28 = bS_[1]
                slots.slot_5 = bS_[2]
                slots.slot_1 = bS_[3]
                slots.slot_9 = bS_[4]
                slots.slot_12 = bS_[5]
                slots.slot_25 = bS_[6]
                temp1 = isfile
                temp2 = "dump.txt"
                temp1 = temp1(temp2)
                slots.slot_28 = temp1
                slots.slot_28 = (not slots.slot_28)
                temp1 = slots.slot_28
                if temp1 then
                    local Hu = {slots.slot_28, slots.slot_5, slots.slot_1, slots.slot_9, slots.slot_12, slots.slot_25}
                    slots.slot_12 = Hu[1]
                    slots.slot_1 = Hu[2]
                    slots.slot_28 = Hu[3]
                    slots.slot_25 = Hu[4]
                    slots.slot_5 = Hu[5]
                    slots.slot_9 = Hu[6]
                    temp1 = writefile
                    temp2 = "dump.txt"
                    temp3 = "-- dump | "
                    temp4 = slots.slot_0.v
                    temp5 = "\n"
                    temp4 = (temp4 .. temp5)
                    temp3 = (temp3 .. temp4)
                    temp1(temp2, temp3)
                    do
                        local jON = {slots.slot_12, slots.slot_28, slots.slot_25, slots.slot_5, slots.slot_9}
                        slots.slot_9 = jON[1]
                        slots.slot_25 = jON[2]
                        slots.slot_12 = jON[3]
                        slots.slot_28 = jON[4]
                        slots.slot_5 = jON[5]
                    end
                else
                    local XEx = {slots.slot_28, slots.slot_5, slots.slot_12}
                    slots.slot_12 = XEx[1]
                    slots.slot_28 = XEx[2]
                    slots.slot_5 = XEx[3]
                    do
                        temp1 = appendfile
                        temp2 = "dump.txt"
                        temp3 = "\n-- [appending | "
                        temp4 = slots.slot_0.v
                        temp5 = "]\n"
                        temp4 = (temp4 .. temp5)
                        temp3 = (temp3 .. temp4)
                        temp1(temp2, temp3)
                        local lw = {slots.slot_12, slots.slot_28, slots.slot_1, slots.slot_9, slots.slot_5, slots.slot_25}
                        slots.slot_9 = lw[1]
                        slots.slot_1 = lw[2]
                        slots.slot_25 = lw[3]
                        slots.slot_12 = lw[4]
                        slots.slot_28 = lw[5]
                        slots.slot_5 = lw[6]
                    end
                end
            end
        end
        temp1 = isfunctionhooked
        slots.slot_9 = temp1
        if not slots.slot_9 then
            local QjS = {slots.slot_9, slots.slot_25, slots.slot_12, slots.slot_28, slots.slot_5}
            slots.slot_12 = QjS[1]
            slots.slot_28 = QjS[2]
            slots.slot_25 = QjS[3]
            slots.slot_5 = QjS[4]
            slots.slot_9 = QjS[5]
        else
            local Mx = {slots.slot_9, slots.slot_25, slots.slot_12, slots.slot_28, slots.slot_5}
            slots.slot_5 = Mx[1]
            slots.slot_9 = Mx[2]
            slots.slot_25 = Mx[3]
            slots.slot_12 = Mx[4]
            slots.slot_28 = Mx[5]
            do
                temp1 = isfunctionhooked
                temp2 = loadstring
                temp1 = temp1(temp2)
                slots.slot_5 = temp1
                local u8Z = {slots.slot_5, slots.slot_9, slots.slot_12, slots.slot_28}
                slots.slot_12 = u8Z[1]
                slots.slot_28 = u8Z[2]
                slots.slot_5 = u8Z[3]
                slots.slot_9 = u8Z[4]
            end
        end
        temp1 = slots.slot_12
        if temp1 then
            do
                local iCV = {slots.slot_12, slots.slot_1, slots.slot_28, slots.slot_25, slots.slot_5, slots.slot_9}
                slots.slot_5 = iCV[1]
                slots.slot_9 = iCV[2]
                slots.slot_12 = iCV[3]
                slots.slot_28 = iCV[4]
                slots.slot_1 = iCV[5]
                slots.slot_25 = iCV[6]
                temp1 = restorefunction
                temp2 = loadstring
                temp1(temp2)
                do
                    local yv = {slots.slot_5, slots.slot_9, slots.slot_12, slots.slot_28}
                    slots.slot_12 = yv[1]
                    slots.slot_28 = yv[2]
                    slots.slot_9 = yv[3]
                    slots.slot_5 = yv[4]
                end
            end
        else
            local jON = {slots.slot_1, slots.slot_28, slots.slot_25, slots.slot_5, slots.slot_9}
            slots.slot_28 = jON[1]
            slots.slot_9 = jON[2]
            slots.slot_5 = jON[3]
            slots.slot_1 = jON[4]
            slots.slot_25 = jON[5]
        end
        do
            temp1 = getgenv
            temp1 = temp1()
            slots.slot_12 = temp1
            temp1 = clonefunction
            temp2 = loadstring
            temp1 = temp1(temp2)
            slots.slot_2 = temp1
            slots.slot_12.__cload = slots.slot_2
            temp1 = newcclosure
            slots.slot_12 = captureLoadstringInput(slots, upvalues)
            temp2 = slots.slot_12
            temp1 = temp1(temp2)
            slots.slot_4 = {v = nil}
            slots.slot_4.v = temp1
            temp1 = getgenv
            temp1 = temp1()
            slots.slot_12 = temp1
            slots.slot_2 = slots.slot_4.v
            slots.slot_12.loadstring = slots.slot_2
            temp1 = true
            upvalues.capture_3.v = temp1
            temp1 = upvalues.capture_4.v
            slots.slot_12 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = 78
            temp3 = 200
            temp4 = 78
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_2 = temp1
            slots.slot_12.BackgroundColor3 = slots.slot_2
            temp1 = upvalues.capture_5.v
            slots.slot_12 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = 78
            temp3 = 200
            temp4 = 78
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_2 = temp1
            slots.slot_12.BackgroundColor3 = slots.slot_2
            temp1 = upvalues.capture_5.v
            slots.slot_12 = temp1
            slots.slot_2 = 0
            slots.slot_12.BackgroundTransparency = slots.slot_2
            temp1 = upvalues.capture_6.v
            slots.slot_12 = temp1
            slots.slot_2 = "intercepting..."
            slots.slot_12.Text = slots.slot_2
            temp1 = upvalues.capture_6.v
            slots.slot_12 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = 115
            temp3 = 115
            temp4 = 140
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_2 = temp1
            slots.slot_12.TextColor3 = slots.slot_2
            temp1 = upvalues.capture_7.v
            slots.slot_12 = temp1
            temp1 = true
            slots.slot_2 = temp1
            slots.slot_12.Visible = slots.slot_2
            temp1 = upvalues.capture_8.v
            slots.slot_12 = temp1
            temp1 = true
            slots.slot_2 = temp1
            slots.slot_12.Visible = slots.slot_2
            temp1 = upvalues.capture_2.v
            slots.slot_12 = temp1
            temp1 = true
            slots.slot_2 = temp1
            slots.slot_12.Visible = slots.slot_2
            temp1 = upvalues.capture_9.v
            slots.slot_12 = temp1
            temp1 = true
            slots.slot_2 = temp1
            slots.slot_12.Visible = slots.slot_2
            temp1 = upvalues.capture_10.v
            slots.slot_12 = temp1
            temp1 = true
            slots.slot_2 = temp1
            slots.slot_12.Visible = slots.slot_2
            temp1 = upvalues.capture_11.v
            slots.slot_12 = temp1
            temp1 = true
            slots.slot_2 = temp1
            slots.slot_12.Visible = slots.slot_2
            temp1 = upvalues.capture_12.v
            temp2 = upvalues.capture_13.v
            temp3 = upvalues.capture_14.v
            slots.slot_12 = {}
            temp4 = UDim2
            temp5 = "new"
            temp4 = temp4[temp5]
            temp5 = 0
            temp6 = 400
            temp7 = 0
            temp8 = 250
            temp4 = temp4(temp5, temp6, temp7, temp8)
            slots.slot_2 = temp4
            slots.slot_12.Size = slots.slot_2
            temp4 = slots.slot_12
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            temp1 = upvalues.capture_12.v
            temp2 = upvalues.capture_15.v
            temp3 = upvalues.capture_14.v
            slots.slot_12 = {}
            temp4 = UDim2
            temp5 = "new"
            temp4 = temp4[temp5]
            temp5 = 0
            temp6 = 12
            temp7 = 0
            temp8 = 228
            temp4 = temp4(temp5, temp6, temp7, temp8)
            slots.slot_2 = temp4
            slots.slot_12.Position = slots.slot_2
            temp4 = slots.slot_12
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            temp1 = upvalues.capture_12.v
            temp2 = upvalues.capture_16.v
            temp3 = upvalues.capture_14.v
            slots.slot_12 = {}
            temp4 = UDim2
            temp5 = "new"
            temp4 = temp4[temp5]
            temp5 = 0
            temp6 = 12
            temp7 = 0
            temp8 = 232
            temp4 = temp4(temp5, temp6, temp7, temp8)
            slots.slot_2 = temp4
            slots.slot_12.Position = slots.slot_2
            temp4 = slots.slot_12
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            temp1.Play(temp1)
            temp1 = upvalues.capture_17.v
            slots.slot_12 = temp1
            slots.slot_2 = "hooked"
            slots.slot_12.Text = slots.slot_2
            temp1 = upvalues.capture_17.v
            slots.slot_12 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = 15
            temp3 = 24
            temp4 = 15
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_2 = temp1
            slots.slot_12.BackgroundColor3 = slots.slot_2
            temp1 = upvalues.capture_18.v
            slots.slot_12 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = 34
            temp3 = 80
            temp4 = 34
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_2 = temp1
            slots.slot_12.Color = slots.slot_2
            temp1 = upvalues.capture_19.v
            temp1()
            temp1 = task
            temp2 = "spawn"
            temp1 = temp1[temp2]
            slots.slot_12 = executeRemoteSource(slots, upvalues)
            temp2 = slots.slot_12
            temp1(temp2)
            local UBR = {slots.slot_12, slots.slot_28, slots.slot_9, slots.slot_5, slots.slot_1, slots.slot_25}
            slots.slot_1 = UBR[1]
            slots.slot_25 = UBR[2]
            slots.slot_28 = UBR[3]
            slots.slot_9 = UBR[4]
            slots.slot_12 = UBR[5]
            slots.slot_5 = UBR[6]
            return
        end
    end
end

-- Проверяет URL и подтверждение перезаписи.
onHookButton = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_50
    upvalues.capture_2 = parent_slots.slot_19
    upvalues.capture_3 = parent_slots.dumpFileLength
    upvalues.capture_4 = parent_slots.slot_25
    upvalues.capture_5 = parent_slots.formatByteCount
    upvalues.capture_6 = parent_slots.slot_20
    upvalues.capture_7 = parent_slots.slot_22
    upvalues.capture_8 = parent_slots.slot_54
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4
        local yv = unpack
        temp1 = upvalues.capture_1.v
        if temp1 then
            local ZO = {slots.slot_5, slots.slot_0, slots.slot_19, slots.slot_12, slots.slot_4, slots.slot_14}
            slots.slot_12 = ZO[1]
            slots.slot_19 = ZO[2]
            slots.slot_14 = ZO[3]
            slots.slot_5 = ZO[4]
            slots.slot_0 = ZO[5]
            slots.slot_4 = ZO[6]
            temp1 = Notify
            temp2 = "already active"
            temp3 = "press 'yes, stop' to kill the hook"
            temp4 = false
            temp1(temp2, temp3, temp4)
            return
        else
            local J6 = {slots.slot_5, slots.slot_0, slots.slot_19, slots.slot_12, slots.slot_4, slots.slot_14}
            slots.slot_19 = J6[1]
            slots.slot_5 = J6[2]
            slots.slot_14 = J6[3]
            slots.slot_4 = J6[4]
            slots.slot_12 = J6[5]
            slots.slot_0 = J6[6]
            temp1 = upvalues.capture_2.v
            temp2 = "Text"
            temp1 = temp1[temp2]
            slots.slot_9 = temp1
            temp1 = slots.slot_9
            temp2 = ""
            temp1 = (temp1 == temp2)
            slots.slot_12 = temp1
            temp1 = slots.slot_12
            if temp1 then
                local u8Z = {slots.slot_19, slots.slot_5, slots.slot_4, slots.slot_12, slots.slot_0}
                slots.slot_4 = u8Z[1]
                slots.slot_12 = u8Z[2]
                slots.slot_5 = u8Z[3]
                slots.slot_0 = u8Z[4]
                slots.slot_19 = u8Z[5]
            else
                do
                    local J6 = {slots.slot_19, slots.slot_5, slots.slot_4, slots.slot_0}
                    slots.slot_5 = J6[1]
                    slots.slot_4 = J6[2]
                    slots.slot_0 = J6[3]
                    slots.slot_19 = J6[4]
                    do
                        temp1 = slots.slot_9
                        temp2 = "http"
                        temp1 = temp1.find(temp1, temp2)
                        slots.slot_19 = temp1
                        slots.slot_19 = (not slots.slot_19)
                        slots.slot_12 = slots.slot_19
                        local Bp = {slots.slot_5, slots.slot_4, slots.slot_0, slots.slot_12}
                        slots.slot_4 = Bp[1]
                        slots.slot_12 = Bp[2]
                        slots.slot_5 = Bp[3]
                        slots.slot_0 = Bp[4]
                    end
                end
            end
            temp1 = slots.slot_0
            if temp1 then
                local Hu = {slots.slot_4, slots.slot_12, slots.slot_14, slots.slot_5, slots.slot_0, slots.slot_19}
                slots.slot_0 = Hu[1]
                slots.slot_4 = Hu[2]
                slots.slot_5 = Hu[3]
                slots.slot_19 = Hu[4]
                slots.slot_12 = Hu[5]
                slots.slot_14 = Hu[6]
                temp1 = upvalues.capture_2.v
                slots.slot_12 = temp1
                slots.slot_14 = "need a valid url"
                slots.slot_12.PlaceholderText = slots.slot_14
                return
            else
                local XEx = {slots.slot_4, slots.slot_12, slots.slot_5, slots.slot_0, slots.slot_19}
                slots.slot_12 = XEx[1]
                slots.slot_0 = XEx[2]
                slots.slot_4 = XEx[3]
                slots.slot_19 = XEx[4]
                slots.slot_5 = XEx[5]
                temp1 = upvalues.capture_3.v
                temp1 = temp1()
                slots.slot_16 = temp1
                temp1 = slots.slot_16
                temp2 = 0
                temp1 = (temp1 > temp2)
                if temp1 then
                    local lw = {slots.slot_0, slots.slot_14, slots.slot_4, slots.slot_19, slots.slot_5}
                    slots.slot_19 = lw[1]
                    slots.slot_0 = lw[2]
                    slots.slot_5 = lw[3]
                    slots.slot_14 = lw[4]
                    slots.slot_4 = lw[5]
                    temp1 = upvalues.capture_4.v
                    slots.slot_14 = temp1
                    temp1 = "dump found ("
                    temp2 = upvalues.capture_5.v
                    temp3 = slots.slot_16
                    temp2 = temp2(temp3)
                    temp3 = ") \226\128\148 overwrite?"
                    temp2 = (temp2 .. temp3)
                    temp1 = (temp1 .. temp2)
                    slots.slot_4 = temp1
                    slots.slot_14.Text = slots.slot_4
                    temp1 = upvalues.capture_6.v
                    slots.slot_14 = temp1
                    temp1 = false
                    slots.slot_4 = temp1
                    slots.slot_14.Visible = slots.slot_4
                    temp1 = upvalues.capture_7.v
                    slots.slot_14 = temp1
                    temp1 = true
                    slots.slot_4 = temp1
                    slots.slot_14.Visible = slots.slot_4
                    return
                else
                    do
                        local iCV = {slots.slot_12, slots.slot_14, slots.slot_4, slots.slot_19}
                        slots.slot_19 = iCV[1]
                        slots.slot_4 = iCV[2]
                        slots.slot_14 = iCV[3]
                        slots.slot_12 = iCV[4]
                        do
                            temp1 = upvalues.capture_8.v
                            temp2 = slots.slot_9
                            temp3 = true
                            temp1(temp2, temp3)
                            local Bp = {slots.slot_19, slots.slot_0, slots.slot_4, slots.slot_14, slots.slot_12, slots.slot_5}
                            slots.slot_4 = Bp[1]
                            slots.slot_12 = Bp[2]
                            slots.slot_19 = Bp[3]
                            slots.slot_5 = Bp[4]
                            slots.slot_14 = Bp[5]
                            slots.slot_0 = Bp[6]
                            return
                        end
                    end
                end
            end
        end
    end
end

-- Подтверждает перезапись существующего файла.
confirmOverwrite = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_19
    upvalues.capture_2 = parent_slots.slot_22
    upvalues.capture_3 = parent_slots.slot_20
    upvalues.capture_4 = parent_slots.slot_54
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3
        local ur = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = "Text"
            temp1 = temp1[temp2]
            slots.slot_16 = temp1
            temp1 = upvalues.capture_2.v
            slots.slot_5 = temp1
            temp1 = false
            slots.slot_19 = temp1
            slots.slot_5.Visible = slots.slot_19
            temp1 = upvalues.capture_3.v
            slots.slot_5 = temp1
            temp1 = true
            slots.slot_19 = temp1
            slots.slot_5.Visible = slots.slot_19
            temp1 = upvalues.capture_4.v
            temp2 = slots.slot_16
            temp3 = true
            temp1(temp2, temp3)
            local yv = {slots.slot_11, slots.slot_4, slots.slot_10, slots.slot_12, slots.slot_19, slots.slot_1}
            slots.slot_4 = yv[1]
            slots.slot_12 = yv[2]
            slots.slot_11 = yv[3]
            slots.slot_10 = yv[4]
            slots.slot_1 = yv[5]
            slots.slot_19 = yv[6]
            return
        end
    end
end

-- Закрывает запрос перезаписи.
cancelOverwrite = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_19
    upvalues.capture_2 = parent_slots.slot_22
    upvalues.capture_3 = parent_slots.slot_20
    upvalues.capture_4 = parent_slots.slot_54
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3
        local UBR = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = "Text"
            temp1 = temp1[temp2]
            temp2 = nil
            slots.slot_22 = temp1
            temp1 = upvalues.capture_2.v
            slots.slot_24 = temp1
            temp1 = false
            slots.slot_19 = temp1
            slots.slot_24.Visible = slots.slot_19
            temp1 = upvalues.capture_3.v
            slots.slot_24 = temp1
            temp1 = true
            slots.slot_19 = temp1
            slots.slot_24.Visible = slots.slot_19
            temp1 = upvalues.capture_4.v
            temp2 = slots.slot_22
            temp3 = false
            temp1(temp2, temp3)
            local Hu = {slots.slot_22, slots.slot_18, slots.slot_2}
            slots.slot_18 = Hu[1]
            slots.slot_2 = Hu[2]
            slots.slot_22 = Hu[3]
            return
        end
    end
end

-- Анимирует закрытие уведомления.
dismissNotification = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_upvalues.capture_2
    upvalues.capture_2 = parent_slots.slot_3
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7, temp8
        local ur = unpack
        do
            temp1 = upvalues.capture_1.v
            temp2 = upvalues.capture_2.v
            temp3 = TweenInfo
            temp4 = "new"
            temp3 = temp3[temp4]
            temp4 = 0.22
            temp5 = Enum
            temp6 = "EasingStyle"
            temp5 = temp5[temp6]
            temp6 = "Quart"
            temp5 = temp5[temp6]
            temp6 = Enum
            temp7 = "EasingDirection"
            temp6 = temp6[temp7]
            temp7 = "In"
            temp6 = temp6[temp7]
            temp3 = temp3(temp4, temp5, temp6)
            slots.slot_4 = {}
            temp4 = UDim2
            temp5 = "new"
            temp4 = temp4[temp5]
            temp5 = 1
            temp6 = 10
            temp7 = 1
            slots.slot_3 = 70
            slots.slot_3 = #slots.slot_3
            temp8 = slots.slot_3
            temp4 = temp4(temp5, temp6, temp7, temp8)
            slots.slot_15 = temp4
            slots.slot_4.Position = slots.slot_15
            temp4 = slots.slot_4
            temp1 = temp1.Create(temp1, temp2, temp3, temp4)
            slots.slot_25 = temp1
            temp1 = slots.slot_25
            temp1.Play(temp1)
            temp1 = slots.slot_25
            temp2 = "Completed"
            temp1 = temp1[temp2]
            slots.slot_4 = destroyNotification(slots, upvalues)
            temp2 = slots.slot_4
            temp1.Connect(temp1, temp2)
            local yv = {slots.slot_18, slots.slot_11, slots.slot_6, slots.slot_2, slots.slot_4}
            slots.slot_2 = yv[1]
            slots.slot_4 = yv[2]
            slots.slot_18 = yv[3]
            slots.slot_6 = yv[4]
            slots.slot_11 = yv[5]
            return
        end
    end
end

-- Анимирует индикатор перехвата.
animateCaptureIndicator = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_upvalues.capture_1
    upvalues.capture_2 = parent_upvalues.capture_2
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5, temp6, temp7
        local J6 = unpack
        while true do
            temp1 = upvalues.capture_1.v
            temp2 = "BackgroundColor3"
            temp1 = temp1[temp2]
            temp2 = Color3
            temp3 = "fromRGB"
            temp2 = temp2[temp3]
            temp3 = 78
            temp4 = 200
            temp5 = 78
            temp2 = temp2(temp3, temp4, temp5)
            temp1 = (temp1 == temp2)
            if temp1 then
                local QjS = {slots.slot_18, slots.slot_14, slots.slot_4, slots.slot_0, slots.slot_15}
                slots.slot_0 = QjS[1]
                slots.slot_18 = QjS[2]
                slots.slot_15 = QjS[3]
                slots.slot_4 = QjS[4]
                slots.slot_14 = QjS[5]
                temp1 = upvalues.capture_2.v
                temp2 = upvalues.capture_1.v
                temp3 = TweenInfo
                temp4 = "new"
                temp3 = temp3[temp4]
                temp4 = 0.9
                temp5 = Enum
                temp6 = "EasingStyle"
                temp5 = temp5[temp6]
                temp6 = "Sine"
                temp5 = temp5[temp6]
                temp6 = Enum
                temp7 = "EasingDirection"
                temp6 = temp6[temp7]
                temp7 = "InOut"
                temp6 = temp6[temp7]
                temp3 = temp3(temp4, temp5, temp6)
                slots.slot_15 = {}
                slots.slot_5 = 0.65
                slots.slot_15.BackgroundTransparency = slots.slot_5
                temp4 = slots.slot_15
                temp1 = temp1.Create(temp1, temp2, temp3, temp4)
                temp1.Play(temp1)
                temp1 = task
                temp2 = "wait"
                temp1 = temp1[temp2]
                temp2 = 0.9
                temp1(temp2)
                temp1 = upvalues.capture_2.v
                temp2 = upvalues.capture_1.v
                temp3 = TweenInfo
                temp4 = "new"
                temp3 = temp3[temp4]
                temp4 = 0.9
                temp5 = Enum
                temp6 = "EasingStyle"
                temp5 = temp5[temp6]
                temp6 = "Sine"
                temp5 = temp5[temp6]
                temp6 = Enum
                temp7 = "EasingDirection"
                temp6 = temp6[temp7]
                temp7 = "InOut"
                temp6 = temp6[temp7]
                temp3 = temp3(temp4, temp5, temp6)
                slots.slot_15 = {}
                slots.slot_5 = 0
                slots.slot_15.BackgroundTransparency = slots.slot_5
                temp4 = slots.slot_15
                temp1 = temp1.Create(temp1, temp2, temp3, temp4)
                temp1.Play(temp1)
                temp1 = task
                temp2 = "wait"
                temp1 = temp1[temp2]
                temp2 = 0.9
                temp1(temp2)
                do
                    local ur = {slots.slot_0, slots.slot_18, slots.slot_15, slots.slot_4, slots.slot_14}
                    slots.slot_18 = ur[1]
                    slots.slot_14 = ur[2]
                    slots.slot_4 = ur[3]
                    slots.slot_0 = ur[4]
                    slots.slot_15 = ur[5]
                end
            else
                local Mx = {slots.slot_18, slots.slot_8, slots.slot_14, slots.slot_4, slots.slot_0}
                slots.slot_4 = Mx[1]
                slots.slot_18 = Mx[2]
                slots.slot_0 = Mx[3]
                slots.slot_8 = Mx[4]
                slots.slot_14 = Mx[5]
                return
            end
        end
    end
end

-- Меняет текст статуса перехвата.
setCaptureStatus = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_upvalues.capture_2
    upvalues.capture_2 = parent_upvalues.capture_1
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4
        local UBR = unpack
        temp1 = upvalues.capture_1.v
        if not temp1 then
            local XEx = {slots.slot_5, slots.slot_9, slots.slot_15, slots.slot_22, slots.slot_16}
            slots.slot_22 = XEx[1]
            slots.slot_16 = XEx[2]
            slots.slot_9 = XEx[3]
            slots.slot_15 = XEx[4]
            slots.slot_5 = XEx[5]
        else
            local Hu = {slots.slot_5, slots.slot_9, slots.slot_15, slots.slot_22}
            slots.slot_15 = Hu[1]
            slots.slot_22 = Hu[2]
            slots.slot_9 = Hu[3]
            slots.slot_5 = Hu[4]
            temp1 = upvalues.capture_2.v
            slots.slot_22 = temp1
            slots.slot_16 = "intercepting..."
            slots.slot_22.Text = slots.slot_16
            temp1 = upvalues.capture_2.v
            slots.slot_22 = temp1
            temp1 = Color3
            temp2 = "fromRGB"
            temp1 = temp1[temp2]
            temp2 = 115
            temp3 = 115
            temp4 = 140
            temp1 = temp1(temp2, temp3, temp4)
            slots.slot_16 = temp1
            slots.slot_22.TextColor3 = slots.slot_16
            do
                local ZO = {slots.slot_15, slots.slot_22, slots.slot_5, slots.slot_16}
                slots.slot_22 = ZO[1]
                slots.slot_16 = ZO[2]
                slots.slot_15 = ZO[3]
                slots.slot_5 = ZO[4]
            end
        end
        return
    end
end

-- Добавляет перехваченный текст в dump.txt.
captureLoadstringInput = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_upvalues.capture_3
    upvalues.capture_2 = parent_upvalues.capture_1
    upvalues.capture_3 = parent_upvalues.capture_2
    return function(...)
        local argumentStack, stackPointer, slots, arguments = {}, 0, {}, {}
        local Mx = unpack
        slots.slot_21 = ...
        local QjS = select("#", ...)
        local ur = 0
        for yv = 2, QjS do
            ur = (ur + 1)
            arguments[ur] = select(yv, ...)
        end
        argumentStack[1] = type
        argumentStack[2] = slots.slot_21
        argumentStack[1] = argumentStack[1](argumentStack[2])
        argumentStack[2] = "string"
        argumentStack[1] = (argumentStack[1] == argumentStack[2])
        slots.slot_17 = argumentStack[1]
        if slots.slot_17 then
            local Bp = {slots.slot_17, slots.slot_18, slots.slot_16, slots.slot_11, slots.slot_23, slots.slot_0}
            slots.slot_11 = Bp[1]
            slots.slot_16 = Bp[2]
            slots.slot_23 = Bp[3]
            slots.slot_0 = Bp[4]
            slots.slot_17 = Bp[5]
            slots.slot_18 = Bp[6]
            do
                argumentStack[1] = upvalues.capture_1.v
                slots.slot_11 = argumentStack[1]
                local Mx = {slots.slot_11, slots.slot_16, slots.slot_23, slots.slot_0, slots.slot_18}
                slots.slot_23 = Mx[1]
                slots.slot_18 = Mx[2]
                slots.slot_0 = Mx[3]
                slots.slot_11 = Mx[4]
                slots.slot_16 = Mx[5]
            end
        else
            local jON = {slots.slot_17, slots.slot_16, slots.slot_23, slots.slot_0}
            slots.slot_23 = jON[1]
            slots.slot_0 = jON[2]
            slots.slot_17 = jON[3]
            slots.slot_16 = jON[4]
        end
        argumentStack[1] = slots.slot_23
        if argumentStack[1] then
            local bS_ = {slots.slot_23, slots.slot_18, slots.slot_0, slots.slot_11, slots.slot_16}
            slots.slot_0 = bS_[1]
            slots.slot_16 = bS_[2]
            slots.slot_18 = bS_[3]
            slots.slot_23 = bS_[4]
            slots.slot_11 = bS_[5]
            argumentStack[1] = upvalues.capture_2.v
            argumentStack[2] = 1
            argumentStack[1] = (argumentStack[1] + argumentStack[2])
            upvalues.capture_2.v = argumentStack[1]
            argumentStack[1] = upvalues.capture_3.v
            slots.slot_0 = argumentStack[1]
            argumentStack[1] = upvalues.capture_2.v
            argumentStack[2] = " capture(s)"
            argumentStack[1] = (argumentStack[1] .. argumentStack[2])
            slots.slot_16 = argumentStack[1]
            slots.slot_0.Text = slots.slot_16
            argumentStack[1] = appendfile
            argumentStack[2] = "dump.txt"
            argumentStack[3] = "\n-- ["
            argumentStack[4] = upvalues.capture_2.v
            argumentStack[5] = "] --\n"
            argumentStack[6] = slots.slot_21
            argumentStack[7] = "\n"
            argumentStack[6] = (argumentStack[6] .. argumentStack[7])
            argumentStack[5] = (argumentStack[5] .. argumentStack[6])
            argumentStack[4] = (argumentStack[4] .. argumentStack[5])
            argumentStack[3] = (argumentStack[3] .. argumentStack[4])
            argumentStack[1](argumentStack[2], argumentStack[3])
            argumentStack[1] = Notify
            argumentStack[2] = "captured #"
            argumentStack[3] = upvalues.capture_2.v
            argumentStack[2] = (argumentStack[2] .. argumentStack[3])
            argumentStack[3] = "written to dump.txt"
            argumentStack[4] = false
            argumentStack[1](argumentStack[2], argumentStack[3], argumentStack[4])
            do
                local lw = {slots.slot_0, slots.slot_16, slots.slot_18, slots.slot_23, slots.slot_17, slots.slot_11}
                slots.slot_18 = lw[1]
                slots.slot_23 = lw[2]
                slots.slot_17 = lw[3]
                slots.slot_16 = lw[4]
                slots.slot_11 = lw[5]
                slots.slot_0 = lw[6]
            end
        else
            local la = {slots.slot_23, slots.slot_18, slots.slot_0, slots.slot_11, slots.slot_17, slots.slot_16}
            slots.slot_18 = la[1]
            slots.slot_23 = la[2]
            slots.slot_17 = la[3]
            slots.slot_16 = la[4]
            slots.slot_11 = la[5]
            slots.slot_0 = la[6]
        end
        argumentStack[1] = anti_tamper_fallback
        argumentStack[2] = getgenv
        argumentStack[2] = argumentStack[2]()
        argumentStack[3] = "__cload"
        argumentStack[2] = argumentStack[2][argumentStack[3]]
        argumentStack[3] = slots.slot_21
        argumentStack[4] = anti_tamper_fallback
        stackPointer = 4
        for XEx = 1, (#arguments) do
                stackPointer = (stackPointer + 1)
                argumentStack[stackPointer] = arguments[XEx]
            end
        stackPointer = call_stack(argumentStack, stackPointer, 1, -1, 1, Mx, anti_tamper_fallback)
        return return_values(argumentStack, stackPointer, -1, Mx, anti_tamper_fallback)
    end
end

-- Обрабатывает запрос и сообщает об ошибках выполнения.
executeRemoteSource = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_slots.slot_0
    upvalues.capture_2 = parent_slots.slot_4
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2, temp3, temp4, temp5
        local yv = unpack
        temp1 = pcall
        slots.slot_9 = fetchRemoteSource(slots, upvalues)
        temp2 = slots.slot_9
        temp1, temp2 = temp1(temp2)
        slots.slot_5 = temp2
        slots.slot_2 = temp1
        slots.slot_9 = slots.slot_2
        slots.slot_9 = (not slots.slot_9)
        temp1 = slots.slot_9
        if temp1 then
            do
                local UBR = {slots.slot_18, slots.slot_2, slots.slot_8, slots.slot_14, slots.slot_3}
                slots.slot_8 = UBR[1]
                slots.slot_3 = UBR[2]
                slots.slot_2 = UBR[3]
                slots.slot_18 = UBR[4]
                slots.slot_14 = UBR[5]
                temp1 = warn
                temp2 = "[dumper] "
                temp3 = tostring
                temp4 = slots.slot_5
                temp3 = temp3(temp4)
                temp2 = (temp2 .. temp3)
                temp1(temp2)
                temp1 = Notify
                temp2 = "exec error"
                temp3 = tostring
                temp4 = slots.slot_5
                temp3 = temp3(temp4)
                temp4 = 1
                temp5 = 48
                temp3 = temp3.sub(temp3, temp4, temp5)
                temp4 = true
                temp1(temp2, temp3, temp4)
                do
                    local Bp = {slots.slot_8, slots.slot_12, slots.slot_3, slots.slot_2, slots.slot_18, slots.slot_14}
                    slots.slot_2 = Bp[1]
                    slots.slot_18 = Bp[2]
                    slots.slot_8 = Bp[3]
                    slots.slot_14 = Bp[4]
                    slots.slot_12 = Bp[5]
                    slots.slot_3 = Bp[6]
                end
            end
        else
            local lw = {slots.slot_18, slots.slot_12, slots.slot_2, slots.slot_8, slots.slot_14}
            slots.slot_2 = lw[1]
            slots.slot_18 = lw[2]
            slots.slot_8 = lw[3]
            slots.slot_14 = lw[4]
            slots.slot_12 = lw[5]
        end
        return
    end
end

-- Удаляет окно уведомления.
destroyNotification = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_upvalues.capture_2
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1
        local XEx = unpack
        do
            temp1 = upvalues.capture_1.v
            temp1.Destroy(temp1)
            local la = {slots.slot_10, slots.slot_5, slots.slot_2, slots.slot_4, slots.slot_11}
            slots.slot_4 = la[1]
            slots.slot_11 = la[2]
            slots.slot_5 = la[3]
            slots.slot_2 = la[4]
            slots.slot_10 = la[5]
            return
        end
    end
end

-- Получает URL через game:HttpGet и запускает loadstring.
fetchRemoteSource = function(parent_slots, parent_upvalues)
    local upvalues = {}
    upvalues.capture_1 = parent_upvalues.capture_1
    upvalues.capture_2 = parent_upvalues.capture_2
    return function(...)
        local stackPointer, slots, arguments = 0, {}, {}
        local temp1, temp2
        local bS_ = unpack
        do
            temp1 = game
            temp2 = upvalues.capture_1.v
            temp1 = temp1.HttpGet(temp1, temp2)
            slots.slot_4 = temp1
            temp1 = upvalues.capture_2.v
            temp2 = slots.slot_4
            temp1 = temp1(temp2)
            temp1()
            local Mx = {slots.slot_10, slots.slot_24, slots.slot_11, slots.slot_23, slots.slot_6, slots.slot_15}
            slots.slot_6 = Mx[1]
            slots.slot_11 = Mx[2]
            slots.slot_10 = Mx[3]
            slots.slot_24 = Mx[4]
            slots.slot_15 = Mx[5]
            slots.slot_23 = Mx[6]
            return
        end
    end
end

return createDumperInterface({}, {})(...)
