sap.ui.define([
    "sap/ui/events/KeyCodes", "./constParam", "./persoUtils", "sap/ui/table/TablePersoController"
], function (e, t, n, o) {
    "use strict";
    let s;
    let r;
    let a;
    let i;
    let c;
    let l;
    let u;
    let d;
    let f = -1;
    let g;
    let p;
    let m;
    let h = false;
    let b;
    let y;
    let P = {};
    let C;
    let I;
    let S;
    let T;
    let x;
    let w;
    let O;
    let E;
    let v;
    let M = "USD";
    let D = "dd/MM/yyyy";
    const F = false;
    return {
        onExit: function () {
                this.oFocusElement = null;
                r = null;
                a = null;
                i = null;
                c = null;
                l = null;
                u = null;
                d = null;
                f = -1;
                g = null;
                p = null;
                h = false;
                b = null;
                y = null;
                P = {};
                C = null;
                I = null;
                S = null;
                T = null;
                x = null
            },
        getDateFormat: function () {
                return D
            },
        setDateFormat: function (e) {
                D = t.getDateFormat(e)
            },
        getCurrency: function () {
                return M
            },
        setCurrency: function (e) {
                M = e
            },
        ui5_version: function () {
                const e = sap.ui.getCore().getConfiguration();
                const t = e.getVersion();
                v = t.getMinor();
                console.log("UI5: " + t.getMajor() + "." + t.getMinor() + "." + t.getPatch())
            },
        isAlloc: function (e) {
                const t = (e >>> 0).toString(2).padStart(2, "0");
                return {
                    res: + t.slice(0, 1) === 1,
                    cap: + t.slice(1) === 1
                }
            },
        oDataModel: function (e) {
                if (e) {
                    w = e
                }
                return w
            },
        setTextModel: function (e) {
                O = e
            },
        setI18nModel: function (e) {
                E = e
            },
        setLocationSettings: function (e, t) {
                this.groupingSeparator = e;
                this.decimalSeparator = t
            },
        getLocationSettings: function () {
                return {groupingSeparator: this.groupingSeparator, decimalSeparator: this.decimalSeparator}
            },
        from_camel_to_underscore: function (e) {
                return e.replace(/(?:^|\.?)([A-Z])/g, function (e, t) {
                    return "_" + t.toLowerCase()
                }).replace(/^_/, "").toUpperCase()
            },
        resText: function (e) {
                let t = this.metaText(e, "textPool");
                if (! t) {
                    t = this.metaText(e)
                }
                return t
            },
        metaText: function (e, t = "textLabels") {
                if (! e) {
                    return null
                }
                const n = O.getProperty("/" + t + "/" + e);
                return n || null
            },
        i18nText: function (e) {
                const t = E ?. getResourceBundle();
                return t ?. getText(e)
            },
        getLabelFromMetadata: (e, t) => {
                const n = w.getMetaModel().getODataEntityType(t);
                const o = n.property.find(t => t.name === e) ?. ["sap:label"];
                return o || e
            },
        metadataColumns: function (e, t) {
                const n = t.getOwnerComponent().getModel("mainModel");
                const o = n.getMetaModel().getODataEntityType(e);
                const s = new sap.ui.model.json.JSONModel({Selection: o.property});
                const r = s.getData().Selection;
                return r.filter(e => e["sap:tech"] !== "true").map(e => ({
                    name: e.name,
                    type: e.type,
                    visible: e["sap:visible"] === "true" || ! e["sap:visible"],
                    label: e["sap:label"],
                    length: e.maxLength,
                    sum: e["sap:sum"] || e["sap:dosum"]
                }))
            },
        setAppSubTitle: function (e) {
                const t = sap.ushell.Container.getRenderer("fiori2");
                t.setHeaderTitle(e)
            },
        get_oTPC_dialog_params: function () {
                return {contentWidth: "600px"}
            },
        editMode: function (e) {
                if (e && typeof e === "boolean") {
                    S = e
                }
                return !! S
            },
        resetModel: function (e, t =[]) {
                Object.keys(e.getData()).forEach(n => {
                    if (! t.includes(n)) {
                        e.setProperty(`/${n}`, null)
                    }
                })
            },
        setCurrentPage: function (e) {
                T = e
            },
        setAppView: function (e) {
                x = e
            },
        showMsg: function (e, t = "Information", n, o = 7e3) {
                if (! e) {
                    return
                }
                if (!this._popup) {
                    this._popup = new sap.ui.core.Popup(new sap.m.MessageStrip({
                        text: e,
                        type: t,
                        showIcon: true,
                        customData: [new sap.ui.core.CustomData(
                                {key: "type", value: "message", writeToDom: true}
                            )]
                    }).addStyleClass("messageClass"));
                    const n = {
                        my: "center bottom",
                        at: "center bottom",
                        of: window,
                        offset: "0 -30",
                        collision: "fit fit"
                    };
                    this._popup.setPosition(n.my, n.at, n.of, n.offset, n.collision)
                } else {
                    this._popup.getContent().setText(e);
                    this._popup.getContent().setType(t)
                }
                switch (this._popup.getOpenState()) {
                    case "OPEN":
                    case "OPENING":
                        break;
                    case "CLOSED":
                    case "CLOSING":
                        this._popup.open()
                }
                if (this._messageTimer) {
                    clearTimeout(this._messageTimer)
                }
                this._messageTimer = setTimeout(() => {
                    this._popup.close()
                }, o)
            },
        hideMessage: function () {
                if (this._popup) {
                    this._popup.close()
                }
            },
        toolbarMessage: function (e, t, n) {
                let o,
                    s,
                    r;
                switch (t) {
                    case "Error": o = "#a32424";
                        s = "sap-icon://message-error";
                        r = "toolErrorClass";
                        break;
                    case "Warning": o = "#f0a102";
                        s = "sap-icon://message-warning";
                        r = "toolWarningClass";
                        break;
                    default: s = "sap-icon://message-information";
                        o = "#31824d";
                        r = "toolInfoClass";
                        break
                }
                T.getModel().setProperty("/toolMsg", e);
                T.getModel().setProperty("/toolMsgIcon", s);
                T.getModel().setProperty("/toolMsgColor", o);
                T.setShowFooter(true);
                T.addStyleClass("hideOverflow");
                T.addStyleClass(r);
                this._timer = true;
                setTimeout(() => {
                    T.removeStyleClass("hideOverflow");
                    T.removeStyleClass(r);
                    T.getModel().setProperty("/toolMsg", "");
                    T.getModel().setProperty("/toolMsgIcon", "");
                    if (this._timer) {
                        T.setShowFooter(false)
                    }
                    this._timer = false
                }, n)
            },
        blockPanel: function () {
                const e = this.ProjectTree().getParent();
                const t = $($(this.getIconTabBar().getDomRef()).children()[0]);
                const n = $($(sap.ui.getCore().byId("idSaveButton").getDomRef()));
                const o = $($(x.byId("idSideNavigation").getDomRef()));
                const s = Array.from(arguments);
                const r = s[0];
                s.shift();
                s.push(n);
                s.push(t);
                s.push(o);
                if (r) {
                    e.addStyleClass("hideBusyIndicator");
                    e.setBusy(true)
                } else {
                    e.removeStyleClass("hideBusyIndicator");
                    e.setBusy(false)
                } s.forEach(function (e) {
                    if (r) {
                        e.addClass("avoid-clicks")
                    } else {
                        e.removeClass("avoid-clicks")
                    }
                })
            },
        valueToNumber: function (e) {
                const t = e.toString().split(this.decimalSeparator);
                const n = t.length > 1 ? t[1] : "00";
                const o = t[0];
                const s = o.split(this.groupingSeparator);
                const r = t.length > 2;
                const a = n.includes(this.groupingSeparator);
                const i = s.some((e, t) => !!(e.includes(this.decimalSeparator) || t !== 0 && s.length > 1 && e.length !== 3));
                if (r || a || i) {
                    return null
                }
                const c = `${
                    o.replace(new RegExp(`\\${
                        this.groupingSeparator
                    }`, "g"), "")
                }.${n}`;
                return isFinite(c) ? Number(c) : null
            },
        numberValidation: function (e, t, n) {
                let o = e.getParameter("value");
                if (t) {
                    return o
                }
                if (o.length === 0) {
                    e.getSource().setValueState(sap.ui.core.ValueState.None);
                    return "0.00"
                }
                const s = o.slice(0, 1) === "+" || o.slice(0, 1) === "-" ? o.slice(0, 1) : "";
                const r = o.slice(o.length - 1) === "%" ? "," : "";
                o = s.length > 0 ? o.slice(1) : o;
                o = r.length > 0 ? o.slice(0, o.length - 1) : o;
                o = this.valueToNumber(o);
                if (isNaN(+ o.slice(o.length - 1)) || isNaN(+ o) || n && (s.length > 0 || r.length > 0)) {
                    e.getSource().setValueState(sap.ui.core.ValueState.Error);
                    return null
                }
                e.getSource().setValueState(sap.ui.core.ValueState.None);
                return s + o + r
            },
        mapEnterToF2: function (t) {
                if (this._blockKey) {
                    return
                }
                if (t.keyCode === e.ENTER) {
                    const n = $.Event("keydown", {keyCode: e.F2});
                    $(t.target).trigger(n)
                }
                if (t.keyCode === e.ALT) {
                    t.preventDefault();
                    t.target.focus();
                    return
                }
                if (t.keyCode === e.ARROW_RIGHT && this._ttt) {
                    $(t.target).trigger("focus");
                    return
                }
                if (t.keyCode === e.TAB) {
                    return
                }
                const n = function (e) {
                    return !!(e && e.length === 1 && e.match(/[0-9+-]/g) || e === "Delete")
                };
                const o = function (e) {
                    return e && e.length === 1 && e.match(/[A-Za-z0-9+-]/g) || e === "Delete"
                };
                if (t.target.nodeName !== "INPUT" && n(t.key) || t.target.nodeName !== "INPUT" && $(t.target.firstChild.firstElementChild).hasClass("txtOnly") && o(t.key)) {
                    this._blockKey = true;
                    const n = $.Event("keydown", {keyCode: e.F2});
                    $(t.target).trigger(n);
                    if (t.keyCode === e.DELETE) {
                        this._deleteKey = true
                    } else {
                        this._deleteKey = false
                    }
                    const o = $.Event("keydown", {keyCode: t.keyCode});
                    $(t.target).trigger(o);
                    this._blockKey = false
                }
            },
        isDelClean: function () {
                return this._deleteKey
            },
        getChildren: function (e, t) {
                const n = function (e, t) {
                    let o = [];
                    if (e.nodes) {
                        e.nodes.forEach(function (e, s) {
                            const r = t + "/nodes/" + s;
                            e.id = e.Objnr;
                            e.path = r;
                            o.push(e);
                            const a = n(e, r);
                            if (a) {
                                o = o.concat(a)
                            }
                        })
                    }
                    return o
                };
                const o = t.match(/^\/[^\/]*\//)[0] + "nodes/0";
                return n(e, o.replace(/\/nodes\/\d{1,3}$/, "")).sort(function e(t, n) {
                    if (t.path<n.path){return-1}if(t.path>n.path) {
                        return 1
                    }
                    return 0
                }).filter(function (e) {
                    return e.path.indexOf(t) >= 0
                })
            },
        expandFromNode: function (e, t) {
                const n = t.getBinding().getPath().slice(1);
                const o = t.getContextByIndex(e).getPath();
                const s = this.getChildren(t.getModel().oData[n], o);
                s.forEach(function (n, o) {
                    t.expand(e + o)
                })
            },
        dateToAbap: function (e) {
                if (! e) {
                    return null
                }
                const t = e.getFullYear().toString(),
                    n = (e.getMonth() + 1).toString().padStart(2, "0"),
                    o = e.getDate().toString().padStart(2, "0");
                return t + n + o
            },
        setAbapToUiTableSetings: function (e, t) {
                switch (e) {
                    case "columns": I = t;
                        break;
                    case "variants": C = t.sort((e, t) => {
                            if (e.Variant<t.Variant){return-1}else{return 1}});break}}, getTableVariants:function(e){if(!e){return C}return C.filter(function(t){return t.Handle===e})}, backEndFunction:function(e, t){T.getModel("mainModel").callFunction("/backendfunction", {method:"GET", urlParameters:{Action:e.action, Name:e.name, Value:e.value}, success:()=> {
                                    if (t) {
                                        t()
                                    }
                                }}
                        )},
                    setGlobalVar:
                    function (e, t, n, o) {
                        this.backEndFunction({
                            action: "SET_GLOBAL_VAR",
                            name: e,
                            value: t
                        }, o)
                    },
                    getTableColumns:
                    function (e) {
                        return I.filter(function (t) {
                            return t.TableName === e
                        }).sort(function (e, t) {
                            if (e.Visible === "X") {
                                return 1
                            }
                            if (t.Visible === "X") {
                                return -1
                            }
                            return parseFloat(e.ColumnOrder) - parseFloat(t.ColumnOrder)
                        })
                    },
                    sortColumns:
                    function (e) {
                        return e.sort(function (e, t) {
                            if (e.Visible === "X") {
                                return 1
                            }
                            if (t.Visible === "X") {
                                return -1
                            }
                            return parseFloat(e.ColumnOrder) - parseFloat(t.ColumnOrder)
                        })
                    },
                    setFreezColumn:
                    function (e, t) {
                        if (! t || t.length === 0) {
                            return
                        }
                        const n = t.reduce(function (e, t, n, o) {
                            const s = !!(n === 0 || o[n - 1].FixedColumn === "X" && o[n - 1].Visible !== "");
                            return t.FixedColumn === "X" && t.Visible !== "X" && s ? n : e
                        }, null);
                        if (n) {
                            e.setFixedColumnCount(n + 1)
                        }
                    },
                    setFcastChgParam:
                    function (e) {
                        P = e
                    },
                    getFcastChgParam:
                    function () {
                        return P
                    },
                    initFcastChgParam:
                    function () {
                        return {
                            Action: "",
                            ActionField: "",
                            ActionValue: "",
                            Key: "",
                            Kstar: "",
                            Objnr: "",
                            Parameter1: "",
                            Parameter2: ""
                        }
                    },
                    saveBusyPanels:
                    function (e, t) {
                        y = t;
                        y.setBusyIndicatorDelay(0);
                        b = e
                    },
                    setBusyTreePanel:
                    function (e) {
                        b.setBusy(e)
                    },
                    setBusyTabPanel:
                    function (e) {
                        y.setBusy(e)
                    },
                    saveNeeded:
                    function (e) {
                        if (e !== null) {
                            h = e
                        }
                        return h
                    },
                    setHostUrl:
                    function (e) {
                        p = e
                    },
                    setRFCHostUrl:
                    function (e) {
                        m = e
                    },
                    getRfcUrl:
                    function () {
                        return m
                    },
                    getHostUrl:
                    function (e) {
                        let t;
                        switch (e) {
                            case "ui5_app": t = p + "/sap/bc/ui5_ui5/";
                                break;
                            case "evm_call": t = (m || p) + "/sap/bc/gui/sap/its/webgui?~transaction=*/NOVECO/EVM_CALL";
                                break;
                            default: t = (m || p) + "/sap/bc/gui/sap/its/webgui?~transaction=*/NOVECO/DDSCREEN L_PARAM-LOW="
                        }
                        return t
                    },
                    revenueFound:
                    function (e) {
                        if (e !== undefined && e !== null) {
                            g = e
                        }
                        return g
                    },
                    formatDate:
                    function (e, t) {
                        const n = sap.ui.core.format.DateFormat.getDateInstance({
                            pattern: t || "yyyyMMdd"
                        });
                        return n.format(e)
                    },
                    setFocusElement:
                    function (e) {
                        s = e
                    },
                    clearFocusElement:
                    function () {
                        s = null
                    },
                    focus:
                    function () {
                        if (s) {
                            s.focus()
                        }
                    },
                    setDataJustUpdated:
                    function (e) {
                        r = e
                    },
                    getDataJustUpdated:
                    function () {
                        return r
                    },
                    setProjectTree:
                    function (e) {
                        a = e
                    },
                    ProjectTree:
                    function () {
                        return a
                    },
                    navigationCheck:
                    function (e) {
                        return e === i.getSelectedKey() && a.getSelectedIndex() >= 0
                    },
                    getNavigationKey:
                    function () {
                        return i ? i.getSelectedKey() : "TAB_PROJECT_KPI"
                    },
                    setProjPath:
                    function (e) {
                        c = e;
                        l = c.match("Objnr='([A-Za-z0-9]*)'")[1];
                        u = c.match("Identification='([A-Za-z0-9]*)'")[1]
                    },
                    setProjectId:
                    function (e) {
                        u = e
                    },
                    getProjPath:
                    function () {
                        return c
                    },
                    setObjnr:
                    function (e) {
                        l = e
                    },
                    getObjnr:
                    function () {
                        return l
                    },
                    setPspid:
                    function (e) {
                        d = e
                    },
                    getPspid:
                    function () {
                        return d
                    },
                    getProjectId:
                    function () {
                        return u
                    },
                    getProjectDescription:
                    function () {
                        return a ?. getModel().oData.oData.find(e => e.Objnr === l)
                    },
                    setProjectTreeSelectionIndex:
                    function (e) {
                        a.setSelectedIndex(e)
                    },
                    clearProjectTreeSelectionIndex:
                    function () {
                        a.setSelectedIndex(-1)
                    },
                    setIconTabBar:
                    function (e) {
                        i = e
                    },
                    getIconTabBar:
                    function () {
                        return i
                    },
                    getTabIndex:
                    function () {
                        return i.getSelectedKey()
                    },
                    saveTreeIndex:
                    function (e) {
                        f = e
                    },
                    getTreeIndex:
                    function () {
                        return f
                    },
                    urlParamOpenDialog:
                    function (e, t, n, o, s, r, a, i) {
                        const c = {
                            PspidRange: i ? i : "",
                            PosidRange: a ? a : "",
                            Pspid: e ? e : "",
                            PspidTo: s ? s : "",
                            Posid: t ? t : "",
                            PosidTo: r ? r : "",
                            PlanPeriod: n ? n : "",
                            Vernr: o ? o : ""
                        };
                        return c
                    },
                    setIconsPool:
                    function () {
                        jQuery.sap.require("sap.ui.core.IconPool");
                        sap.ui.core.IconPool.addIcon("icon-top", "extra", "BusinessSuiteInAppSymbols", "e031");
                        sap.ui.core.IconPool.addIcon("splitter", "extra", "SAP-icons-TNT", "e067");
                        sap.ui.core.IconPool.addIcon("references", "extra", "SAP-icons-TNT", "e04f");
                        sap.ui.core.IconPool.addIcon("icon-tv", "extra", "BusinessSuiteInAppSymbols", "e0bc");
                        sap.ui.core.IconPool.addIcon("icon-rescheduling", "extra", "BusinessSuiteInAppSymbols", "e0ca");
                        sap.ui.core.IconPool.addIcon("icon-material", "extra", "BusinessSuiteInAppSymbols", "e082");
                        sap.ui.core.IconPool.addIcon("icon-main-milestone", "extra", "BusinessSuiteInAppSymbols", "e10f");
                        sap.ui.core.IconPool.addIcon("icon-line-bar-chart", "extra", "BusinessSuiteInAppSymbols", "e053");
                        sap.ui.core.IconPool.addIcon("icon-stock-warehouse", "extra", "BusinessSuiteInAppSymbols", "e132");
                        sap.ui.core.IconPool.addIcon("service-task", "extra", "SAP-icons-TNT", "e036");
                        sap.ui.core.IconPool.addIcon("workbench", "extra", "SAP-workbench", "e028");
                        sap.ui.core.IconPool.addIcon("PD", "extra", "SAP-workbench", "e029");
                        sap.ui.core.IconPool.addIcon("NP", "extra", "SAP-workbench", "e02a");
                        sap.ui.core.IconPool.addIcon("PR", "extra", "SAP-workbench", "e027");
                        sap.ui.core.IconPool.addIcon("NV", "extra", "SAP-workbench", "e025");
                        sap.ui.core.IconPool.addIcon("capacity", "extra", "SAP-workbench", "e02b");
                        sap.ui.core.IconPool.addIcon("NE", "extra", "SAP-workbench", "e02c");
                        sap.ui.core.IconPool.addIcon("aggregator", "extra", "SAP-icons-TNT", "e066");
                        sap.ui.core.IconPool.addIcon("icon-section", "extra", "BusinessSuiteInAppSymbols", "e0a3");
                        sap.ui.core.IconPool.addIcon("communication-path", "extra", "SAP-icons-TNT", "e05d");
                        sap.ui.core.IconPool.addIcon("note-connection", "extra", "SAP-icons-TNT", "e05e")
                    },
                    onOpenPopover:
                    function (e, t, n) {
                        const o = e.getSource();
                        const s = "_" + e.getSource().getId().replace(/_/g, "").replace(/-/g, "");
                        const r = o.getCustomData().find(e => e.getKey() === "profile");
                        const a = sap.ui.require("sap/ui/core/Fragment");
                        if (! t[s]) {
                            a.load({id: s, name: "com.noveco.pmwb.view.f.tableProfile", controller: t}).then(e => {
                                e.getContent()[0].attachSelect(function (e) {
                                    const n = e.getParameter("listItem").getBindingContext().getObject().Variant;
                                    const o = e.getParameter("listItem").getBindingContext().getObject().Handle;
                                    t.onSelectProfile(n, o, t);
                                    r.setValue(n);
                                    t[s].close()
                                });
                                t[s] = e;
                                t.getView().addDependent(t[s]);
                                const a = t[s].getContent()[0];
                                if (n) {
                                    a.getBinding("items").filter(n)
                                }
                                if (r) {
                                    a.setSelectedItem(a.getItems().find(e => e.getTitle() === r.getValue()))
                                }
                                t[s].openBy(o)
                            })
                        } else {
                            if (t[s].isOpen()) {
                                t[s].close()
                            } else {
                                t[s].openBy(o);
                                if (n) {
                                    t[s].getContent()[0].getBinding("items").filter(n)
                                }
                                const e = t[s].getContent()[0];
                                if (r) {
                                    e.setSelectedItem(e.getItems().find(e => e.getTitle() === r.getValue()))
                                }
                            }
                        }
                    },
                    defaultProfile:
                    function (e, t, n) {
                        const o = typeof e !== "object" ? n.byId(e) : e;
                        o.addCustomData(new sap.ui.core.CustomData({key: "profile", value: t}))
                    },
                    getProjHdr:
                    function (e, n) {
                        e.read("/ProjectHdrSet", {
                            success: (
                                {results: e}
                            ) => {
                                const o = t.statIcon(e[0].statusIcon);
                                const s = {
                                    btnEdit: ! e[0].g_history_display,
                                    btnSave: this.getProjectId() ? e[0].celemDirty : false,
                                    btnOpen: true,
                                    btnRecalc: this.getProjectId() && ! e[0].celemDirty && ! e[0].g_history_display,
                                    chgBtnIcon: e[0].changeMode ? "sap-icon://display" : "sap-icon://edit",
                                    chgBtnText: e[0].changeMode ? "Display" : "Change",
                                    chgMode: this.getProjectId() ? e[0].changeMode : false,
                                    progressTab: e[0].progressTab,
                                    detCtcPlanTab: e[0].detCtcPlanTab,
                                    riskManagementTab: e[0].riskManagementTab,
                                    SalesOrdersTab: e[0].salesOrdersTab,
                                    showPoList: e[0].showPoList,
                                    overheadsFound: e[0].overheadsFound,
                                    milestoneTab: e[0].milestoneTab,
                                    toolBarsActive: true,
                                    revenueFound: this.revenueFound(),
                                    statusIcon: o.icon,
                                    statusColor: o.color,
                                    cashActive: !! e[0].cashActive
                                };
                                if (this.appTest) {
                                    s.chgBtnIcon = this.bEdit ? "sap-icon://display" : "sap-icon://edit";
                                    s.chgBtnText = this.bEdit ? "Display" : "Change";
                                    s.chgMode = this.bEdit
                                }
                                n.setProperty("/toolBar", s)
                            }
                        })
                    },
                    doGroup1:
                    function (e, t, n, o = {
                        totalSum : true,
                        subSum : false
                    }) {
                        const {totalSum: s} = o;
                        if (! e) {
                            return t
                        }
                        const r = typeof groupBy === "string" ? [e] : e;
                        const a = n.filter(e => e.DoSum === "X").reduce((e, t) => ({
                            ... e,
                            [t.ColumnName]: 0
                        }), {});
                        const i = [
                            ...Object.keys(a),
                            ... r
                        ];
                        const c = (e, t) => {
                            e.forEach(function (e) {
                                i.forEach(function (n) {
                                    if (! r.includes(n)) {
                                        const o = t[n] + Number(e[n]);
                                        t[n] = Number(o.toFixed(2))
                                    } else {
                                        t[n] = e[n]
                                    }
                                })
                            });
                            return t
                        };
                        const l = (e, t, n) => {
                            const o = Object.groupBy(e, e => e[t]);
                            const s = Object.entries(o);
                            return s.map(([e, o]) => {
                                const s = structuredClone(n);
                                s[t] = e;
                                s._sumRow = true;
                                return {
                                    ... c(o, s),
                                    nodes: o.map(
                                        ({
                                            [t]: e,
                                            ... n
                                        }) => n
                                    )
                                }
                            })
                        };
                        let u = t;
                        r.forEach(e => {
                            u = l(u, e, a)
                        });
                        if (s) {
                            const e = c(u, structuredClone(a));
                            r.forEach(t => {
                                e[t] = "*"
                            });
                            e._sumRow = true;
                            u.push(e)
                        }
                        return u
                    },
                    buildTree:
                    function (e, t, n) {
                        const o = [];
                        const s = {};
                        let r = null;
                        let a;
                        let i;
                        const c = e.reduce((e, t) => ! e || t[n] < e ? t[n] : e, null);
                        for (let n = 0, o = e.length; n < o; n++) {
                            a = e[n];
                            s[a[t]] = Object.assign({}, a);
                            s[a[t]].nodes = []
                        }
                        for (const e in s) {
                            if (s.hasOwnProperty(e)) {
                                i = s[e];
                                if (i[n] === c && i[t] === c) {
                                    r = i
                                } else if (i[n] !== c) {
                                    s[i[n]] ?. nodes.push(i)
                                } else {
                                    o.push(i)
                                }
                            }
                        }
                        if (r) {
                            r.nodes = o
                        }
                        return {
                            nodes: r ? [r] : o
                        }
                    },
                    navigateTree:
                    function (e) {
                        if (! e ?. navKey) {
                            return
                        }
                        const t = e.oTree || a;
                        const n = e.navKey;
                        const o = e.dataPath || "oData";
                        const s = e.field || "ProjId";
                        const r = t;
                        const i = r.getModel().getData()[o];
                        if (! i) {
                            return
                        }
                        const c = this.getParents(i, [], n);
                        c.forEach(function (e) {
                            for (let t = 0; t < r.getBinding().getLength(); t++) {
                                if (e[s] === r.getContextByIndex(t).getObject()[s]) {
                                    r.expand(t)
                                }
                            }
                        });
                        let l = -1,
                            u = 0;
                        do {
                            if (r.getContextByIndex(u).getObject()[s] === n) {
                                l = u
                            }
                            u = u + 1
                        } while (r.getContextByIndex(u) && l === -1);
                        r.setSelectedIndex(l);
                        const d = r.getVisibleRowCount();
                        const f = r.getFirstVisibleRow();
                        if (l <= f || l >= d + f) {
                            r.setFirstVisibleRow(l > 0 ? l - 1 : 0)
                        }
                    },
                    getParents:
                    function (e, t, n) {
                        const o = e.find(e => e.ProjId === n || e.Id === n);
                        if (o) {
                            t.splice(0, 0, o);
                            if (+ o.ParentId === 0) {
                                return t
                            }
                            this.getParents(e, t, o.ParentId)
                        }
                        return t
                    },
                    navigateTreeByPosid:
                    function (e, t = a, n = "oData") {
                        const o = t;
                        const s = o.getModel().getData()[n];
                        if (! s) {
                            return
                        }
                        const r = this.getParents(s, [], e);
                        r.forEach(function (e, t) {
                            for (let t = 0; t < o.getBinding().getLength(); t++) {
                                if (e.ProjId === o.getContextByIndex(t).getObject().ProjId) {
                                    o.expand(t)
                                }
                            }
                        });
                        let i = -1,
                            c = 0;
                        do {
                            if (o.getContextByIndex(c).getObject().ProjId === e) {
                                i = c
                            }
                            c = c + 1
                        } while (o.getContextByIndex(c) && i === -1);
                        o.setSelectedIndex(i);
                        const l = o.getVisibleRowCount();
                        const u = o.getFirstVisibleRow();
                        if (i <= u || i >= l + u) {
                            o.setFirstVisibleRow(i > 0 ? i - 1 : 0)
                        }
                    },
                    dynTable:
                    function (e) {
                        const {
                            dynTable: t,
                            myarray: n,
                            kpiParameters: o,
                            vShowSumRow: s,
                            vShowSumCol: r,
                            vFractionDigits: a,
                            hideZero: i
                        } = e;
                        const {columnName: c, columnId: l} = e.kpiColumns;
                        const u = [];
                        const d = [];
                        const f = [];
                        const g = {};
                        u.push({columnId: "Name", Buper: "Name"});
                        if (r) {
                            u.push({columnId: "Total", Buper: "Total"})
                        }
                        n.forEach(function (e) {
                            u.push({columnId: e[c], Buper: e[l]});
                            const t = Object.keys(o);
                            t.forEach((n, s) => {
                                if (s > f.length - 1) {
                                    f.push({});
                                    f[s].Name = t[s];
                                    if (r) {
                                        f[s].Total = "0.00"
                                    }
                                }
                                if (i) {
                                    f[s][e[c]] = ! e[Object.values(o)[s]] ||+ e[Object.values(o)[s]] === 0 ? null : e[Object.values(o)[s]]
                                } else {
                                    f[s][e[c]] = e[Object.values(o)[s]]
                                }
                                if (parseFloat(e[Object.values(o)[s]]).toFixed(0) !== "NaN") {
                                    if (r) {
                                        f[s].Total = parseFloat(+ f[s].Total + + e[Object.values(o)[s]]).toFixed(2)
                                    }
                                    if (g[e[c]] === undefined) {
                                        g[e[c]] = "0.00";
                                        g.Name = "*"
                                    }
                                    g[e[c]] = parseFloat(+ g[e[c]] + + e[Object.values(o)[s]]).toFixed(2)
                                } else {
                                    f[s][e[c]] = i ? null : "0.00"
                                }
                            })
                        });
                        f.forEach(function (e) {
                            d.push(e);
                            Object.keys(e).forEach(function (e) {})
                        });
                        if (s === true) {
                            d.push(g)
                        }
                        if (t.getId().indexOf("idCumPeriodViewTable") >= 0) {
                            t.addDelegate({
                                onAfterRendering: () => {
                                    t.getRows().forEach(e => {
                                        const n = t.getRows()[e].getId();
                                        const o = t.getRows()[e].getCells()[0].getProperty("text");
                                        switch (o) {
                                            case "Cash Out":
                                            case "Cash Out Cumul.":
                                                $("#" + n).css("-webkit-text-fill-color", "#980000");
                                                break;
                                            case "Cash In":
                                            case "Cash In Cumul.":
                                                $("#" + n).css("-webkit-text-fill-color", "#006925");
                                                break;
                                            case "Balance":
                                                for (let n = 1; n < t.getRows()[e].getCells().length; n++) {
                                                    const o = parseFloat(t.getRows()[e].getCells()[n].getText());
                                                    const s = t.getRows()[e].getCells()[n].getParent().getId() + "-col" + n;
                                                    if (o > 0) {
                                                        $("#" + s).css("background-color", "#d8ffc0")
                                                    } else if (o < 0) {
                                                        $("#" + s).css("background-color", "#ffc0c0")
                                                    } else {
                                                        $("#" + s).css("background-color", "white")
                                                    }
                                                }
                                                break;
                                            default:
                                                $("#" + n).css("-webkit-text-fill-color", "#333333")
                                        }
                                    })
                                }
                            })
                        }
                        if (t.getId().indexOf("idProgressTable") >= 0) {
                            t.addDelegate({
                                onAfterRendering: function () {
                                    t.getRows().forEach(e => {
                                        const t = e.getCells();
                                        switch (t[0].getProperty("text")) {
                                            case "Schedule Var.": t.forEach(e => {
                                                    const t = e.getId();
                                                    const n = parseFloat(e.getText());
                                                    if (+ n > 0) {
                                                        $("#" + t).css("color", "#235802")
                                                    } else if (n < 0) {
                                                        $("#" + t).css("color", "#a90e0e")
                                                    }
                                                });
                                                break;
                                            default:
                                        }
                                    })
                                }
                            })
                        }
                        const p = new sap.ui.model.json.JSONModel;
                        p.setData({columns: u, rows: d});
                        t.setModel(p);
                        if (! t.getBinding("columns")) {
                            t.bindColumns("/columns", (e, n) => {
                                const o = n.getObject().columnId;
                                return new sap.ui.table.Column({
                                    id: t.getId() + n.getObject().Buper,
                                    visible: true,
                                    grouped: null,
                                    sortProperty: false,
                                    filterProperty: false,
                                    showFilterMenuEntry: false,
                                    showSortMenuEntry: false,
                                    width: o === "Name" ? "10rem" : "8rem",
                                    label: o,
                                    template: new sap.m.Text(
                                        {
                                            text: {
                                                path: o,
                                                type: o !== "Name" ? this.floatType(a) : new sap.ui.model.type.String,
                                                formatter: function (e) {
                                                    if (o !== "Name" && o !== "Total") {
                                                        this.addStyleClass("none")
                                                    } else {
                                                        this.addStyleClass("initRows")
                                                    }
                                                    return e
                                                }
                                            }
                                        }
                                    ),
                                    hAlign: o === "Name" ? "Begin" : "End"
                                })
                            })
                        }
                        t.bindRows({path: "/rows"})
                    },
                    jsonDecimalConversion:
                    function (e, t) {
                        const n = [];
                        const o = T.getModel("mainModel");
                        const s = o.getMetaModel().getODataEntityType(t);
                        s.property.forEach(function (e) {
                            if (e.type === "Edm.Decimal") {
                                n.push(e.name)
                            }
                        });
                        return e.map(e => {
                            n.forEach(t => {
                                e[t] = parseFloat(e[t])
                            });
                            return e
                        })
                    },
                    floatType:
                    function (e) {
                        const t = new sap.ui.model.type.Float({
                            groupingEnabled: true,
                            groupingSeparator: this.groupingSeparator,
                            decimalSeparator: this.decimalSeparator,
                            minFractionDigits: e || 0,
                            maxFractionDigits: e || 0,
                            preserveDecimals: false
                        });
                        if (parseInt(v, 10) > 60) {
                            t.roundingMode = "HALF_CEILING"
                        }
                        return t
                    },
                    testMode:
                    function () {
                        return F
                    },
                    groupBy:
                    function (e, t) {
                        return e.reduce(function (e, n) {
                            e[n[t]] = n;
                            return e
                        }, {})
                    },
                    setTableColumns:
                    function (e, t, s) {
                        const r = e.oData,
                            a = e.oModel,
                            i = e.tableId,
                            c = e.metaTable,
                            l = e.columnDataPath,
                            u = e.oTable,
                            d = !!(typeof e.bSave === "undefined" || e.bSave);
                        let f = e.calcFixedColumns === undefined ? true : e.calcFixedColumns;
                        let g = "";
                        const p = s.getOwnerComponent().getModel("mainModel");
                        if (r && r.length > 0) {
                            r.sort(function (e, t) {
                                return parseFloat(e.ColumnOrder) - parseFloat(t.ColumnOrder)
                            });
                            g = r[0].Variant ? r[0].Variant.replace(/\W/g, "") : "";
                            a.setProperty("/" + l, r)
                        } else {
                            f = false;
                            a.setProperty("/" + l, []);
                            const e = p.getMetaModel().getODataEntityType(c);
                            e.property.forEach(function (e) {
                                const t = {
                                    ColumnName: e.name,
                                    Visible: false
                                };
                                a.oData[l].push(t)
                            })
                        }
                        if (! u.getBinding("columns")) {
                            u.bindColumns({
                                path: "/" + l,
                                factory: (e, n) => {
                                    const o = n.getObject().ColumnName;
                                    const s = n.getObject().Visible;
                                    let r = {};
                                    const a = p.getMetaModel().getODataEntityType(c);
                                    if (a) {
                                        r = a.property.find(e => e.name === o)
                                    }
                                    if (o === "GroupBy" && ! r) {
                                        r.name = o;
                                        r.type = "Edm.String";
                                        r["sap:label"] = "Period";
                                        r.maxLength = 8
                                    }
                                    if (o === "Eac" && c !== "NOVECO.UI5_PMWB_SRV.ProjectNode") {
                                        r.name = o;
                                        r.type = "Edm.Decimal";
                                        r["sap:label"] = this.i18nText("g_text_eac_l");
                                        r.maxLength = 8
                                    }
                                    if (! r) {
                                        return null
                                    }
                                    return t(o, s, r, i + r.name)
                                }
                            })
                        }
                        if (! d) {
                            if (f) {
                                this.setFreezColumn(u, r)
                            }
                            return
                        }
                        const m = "_oTPC" + i;
                        if (s[m]) {
                            s[m].destroy();
                            s[m] = null
                        }
                        const h = {
                            Command: "GET",
                            Control_id: i + g,
                            Value: ""
                        };
                        p.callFunction("/appperso", {
                            method: "GET",
                            urlParameters: h,
                            success: e => {
                                const t = e.results[0] ? e.results[0].PersoString : "{}";
                                const a = JSON.parse(t);
                                if (a.fixColCount) {
                                    u.setFixedColumnCount(+ a.fixColCount)
                                } else {
                                    this.setFreezColumn(u, r)
                                } s[m] = new o({
                                    table: u,
                                    persoService: n.PersoService(i + g, {
                                        actionModel: p,
                                        oTable: u
                                    }, t)
                                })
                            },
                            error: function (e) {}
                        });
                        u.addCustomData(new sap.ui.core.CustomData({key: "persoKey", value: "PersoTable"}))
                    }
            }
        }
    );
    // # sourceMappingURL=Util.js.map
