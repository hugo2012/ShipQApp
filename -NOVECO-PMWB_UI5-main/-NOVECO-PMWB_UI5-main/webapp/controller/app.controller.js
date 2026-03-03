sap.ui.define([
    "com/noveco/pmwb/utils/serverMessages",
    "com/noveco/pmwb/utils/Util",
    "com/noveco/pmwb/controller/baseController",
    "sap/ui/events/KeyCodes",
    "sap/ui/core/Fragment",
    "com/noveco/pmwb/controller/OpenProject.controller",
    "com/noveco/pmwb/utils/persoUtils",
    "com/noveco/pmwb/custom/Label"
], function (e, t, o, s, a, i, n, r) {
    "use strict";
    return o.extend("com.noveco.pmwb.controller.app", {
        oOpenPrjCtrl: new i,
        onInit: function () {
            t.ui5_version();
            const o = this.getView();
            $(window).on("beforeunlolad", e => {
                if (!window._show_message) {
                    return "message"
                }
                return null
            });
            e.initSrvMessages(this, this.getView());
            t.setIconsPool();
            this._Page = this.byId("wrapPage");
            t.setCurrentPage(this._Page);
            t.setAppView(this);
            this._treeModel = this.treeModel();
            this._uiModel = this.uiModel();
            this._oModel = this.mainModel();
            this._f4Model = this.f4Model();
            o.setModel(this._treeModel);
            o.setModel(this._uiModel, "header");
            t.oDataModel(this._oModel);
            o.setModel(this.getOwnerComponent().getModel("images"), "images");
            this.projectHeader(true);
            this.getOPFormData();
            this.setBackEndPing();
            this.getConfig();
            this.mainModel().callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "GETHOST",
                    Name: "GETHOST",
                    Value: "GETHOST"
                },
                success: (e, o) => {
                    let s;
                    if (this.getOwnerComponent().getModel("mainModel")._getServerUrl().includes("//webide")) {
                        s = e.results[0].__metadata.uri.split("/");
                        s = `${
                            s[0]
                        }//${
                            s[2]
                        }`
                    } else {
                        s = this.getOwnerComponent().getModel("mainModel")._getServerUrl().replace(/\/\s*$/, "")
                    } t.setHostUrl(s);
                    console.log(s);
                    if (e.results.length !== 0) {
                        t.setRFCHostUrl(e.results[0].Name);
                        console.log(e.results[0].Name)
                    }
                },
                error: function (e) {}
            });
            this.ext_callId = null;
            const i = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView())).getComponentData().startupParameters;
            if (i ?. projectId) {
                this.ext_callId = i.projectId[0]
            }
            if (i ?. vernr) {
                this.ext_vernr = i.vernr[0]
            }
            if (i ?. posid) {
                this.ext_posid = i.posid[0]
            }
            document.addEventListener("keydown", function e(t) {
                if (t.keyCode === s.TAB) {
                    t.preventDefault()
                }
            });
            const n = "com.noveco.pmwb.view.f.appToolbarWBFLP";
            const r = sap.ushell.Container.getRenderer("fiori2");
            r.addHeaderEndItem("sap.ushell.ui.shell.ShellHeadItem", {
                id: "novecoLogo",
                icon: $.sap.getModulePath("com.noveco.pmwb", "/images/noveco_name.svg")
            }, true).addStyleClass("noveco_logo");
            a.load({name: n, controller: this}).then(e => {
                e.forEach(e => this.byId("appToolBarHeader").addContent(e))
            });
            this.routerMatchEvents();
            this.byId("idSideNavigation").attachItemSelect(e => {
                this.onSideNavigationItem(e)
            });
            setTimeout(() => {
                this.checkExtCall()
            }, 3e3)
        },
        getConfig: function () {
            this.mainModel().callFunction("/getConfig", {
                method: "GET",
                success: (
                    {getConfig: e}
                ) => {
                    const [o, s] = e.decimalNotation === "X" ? [",", "."] : [".", ","];
                    t.setLocationSettings(o, s);
                    t.setDateFormat(e.dateFormat);
                    this.uiModel().setProperty("/config", {
                        fnResource: e.cfgResourcePlan,
                        fnCapacity: e.cfgCapacityPlan,
                        licensed: e.licensed,
                        dateFormat: t.getDateFormat()
                    });
                    if (! e.licensed) {
                        this.byId("toolPage").addStyleClass("hideBusyIndicator");
                        this.byId("toolPage").setBusy(true)
                    }
                }
            })
        },
        routerMatchEvents: function () {
            const e = sap.ui.core.UIComponent.getRouterFor(this);
            const t = this.getOwnerComponent().getModel("mainModel");
            t.getMetaModel().loaded().then(() => {
                if (this._uiModel.getProperty("/ctrl/defaultApp")) {
                    e.navTo("workBench", {})
                } else {
                    e.getTargets().getTarget("workBench")._load();
                    e.navTo("ganttAPP", {})
                }
            });
            e.attachRoutePatternMatched(e => {
                const t = e.getParameter("name");
                switch (t) {
                    case "ganttAPP":
                    case "projectGantt":
                        this._uiModel.setProperty("/ui/btnReschedule", true);
                        this._uiModel.setProperty("/ui/btnRecalcVisible", false);
                        this._uiModel.setProperty("/ui/btnResGanttReload", false);
                        break;
                    case "workBench":
                        this._uiModel.setProperty("/ui/btnReschedule", false);
                        this._uiModel.setProperty("/ui/btnRecalcVisible", true);
                        this._uiModel.setProperty("/ui/relation", false);
                        this._uiModel.setProperty("/ui/btnResGanttReload", false);
                        break;
                    case "capacityGantt":
                        this._uiModel.setProperty("/ui/btnReschedule", false);
                        this._uiModel.setProperty("/ui/btnResGanttReload", false);
                        break;
                    case "resourceGantt":
                        this._uiModel.setProperty("/ui/btnReschedule", false);
                        this._uiModel.setProperty("/ui/btnResGanttReload", true);
                        break
                }
                this.getOwnerComponent().getService("ShellUIService").then(e => {
                    const t = this._uiModel.getProperty("/ctrl/defaultApp") ? this.get18nText("appDefault") : this.get18nText("appGantt");
                    e.setTitle(t)
                })
            })
        },
        onExit: function () {},
        checkExtCall: function () {
            if (this.ext_callId) {
                this.mainModel().callFunction("/openDialog", {
                    method: "GET",
                    urlParameters: {
                        Pspid: this.ext_callId,
                        Vernr: "",
                        PspidRange: "",
                        PosidRange: "",
                        PspidTo: "",
                        Posid: this.ext_posid ? this.ext_posid : "",
                        PosidTo: "",
                        PlanPeriod: ""
                    },
                    success: e => {
                        t.setProjectId(this.ext_callId);
                        t.saveTreeIndex(-1);
                        this.loadProjectData(this.ext_callId, {open_from: "X"})
                    }
                })
            }
        },
        onOpenPopover: function (e) {
            let o;
            console.log("profiles load");
            const s = e.getSource().getParent().data().persoId;
            switch (s) {
                case "idHistoryTable": o = "HIST";
                    const s = [];
                    s.push(new sap.ui.model.Filter("Handle", sap.ui.model.FilterOperator.EQ, o));
                    t.onOpenPopover(e, this, s);
                    break;
                case "idTreeTable": o = "PRJT";
                    sap.ui.getCore().getEventBus().publish("menu", "openPersoPopover", e);
                    break
            }
        },
        onOpenPress: async function () {
            const e = this.mainModel();
            if (this.uiModel().oData.toolBar.btnSave) {
                e.callFunction("/backendfunction", {
                    method: "GET",
                    urlParameters: {
                        Action: "MESSAGE",
                        Name: "",
                        Value: "SAVE_MESSAGE"
                    },
                    success: function (e) {}
                })
            } else if (!this._oPopover) {
                const t = await a.load({id: "idOpenFragment", name: "com.noveco.pmwb.view.f.OpenProject", controller: this});
                this.getOPFormData(true);
                const o = this.oOpenPrjCtrl.getById("idProjectListTable");
                this.getOwnerComponent().getModel("mainModel").callFunction("/getProfile", {
                    method: "GET",
                    urlParameters: {
                        report: "/NOVECO/EPM_WORKBENCH",
                        handle: "OPLS",
                        variant: ""
                    },
                    success: () => {}
                });
                e.callFunction("/appperso", {
                    method: "GET",
                    urlParameters: {
                        Command: "GET",
                        Control_id: "idProjectListTable",
                        Value: ""
                    },
                    success: (
                        {results: t}
                    ) => {
                        const s = t ?. length ? t[0].PersoString : "{}";
                        this._projectListTable = new sap.ui.table.TablePersoController({
                            table: o,
                            persoService: n.PersoService("idProjectListTable", {
                                actionModel: e,
                                oTable: o
                            }, s)
                        })
                    }
                });
                o.addCustomData(new sap.ui.core.CustomData({key: "persoKey", value: "PersoTable"}));
                this._oPopover = t;
                this.getView().addDependent(this._oPopover);
                this.setupTable(o, "/project_pick", this.f4Model());
                o.setEnableBusyIndicator(true);
                this.setOPFilter();
                this.oOpenPrjCtrl.onInit(this);
                this._oPopover.setModel(this.f4Model());
                this._oPopover.setModel(this._uiModel, "uiModel");
                this._oPopover.open()
            } else {
                this.getOPFormData(true);
                this._oPopover.open()
            }
        },
        afterViewChange: function (e) {},
        onExpand: function (e) {
            e.getSource().addCustomData(new sap.ui.core.CustomData({key: "persoId", value: this._uiModel.getProperty("/ui/persoId")}));
            sap.ui.getCore().getEventBus().publish("menu", "expendTree", e)
        },
        closeDialog: function (e) {
            if (e) {
                this.loadProjectData(t.getProjectId(), {cancel: true})
            }
            this._oIntervalDialog.close();
            this._oIntervalDialog.destroy();
            this._oIntervalDialog = null
        },
        copyVersion: function () {
            this.loadProjectData(t.getProjectId(), {
                versi: sap.ui.getCore().byId("idSrcVer").getValue(),
                versi_t: sap.ui.getCore().byId("idDstVer").getValue(),
                copy: sap.ui.getCore().byId("idCopyNetwork").getSelected()
            });
            if (this._oIntervalDialog) {
                this._oIntervalDialog.close();
                this._oIntervalDialog.destroy();
                this._oIntervalDialog = null
            } else {
                this.closeDialog()
            }
        },
        onSideNavigationItem: function (e) {
            const o = e.getParameter("item").getKey();
            const s = this._uiModel.getProperty("/ui/sideCurrent");
            const a = e => [
                "workbench",
                "gantt",
                "cap_gantt",
                "res_gantt",
                "gantt_relations"
            ].includes(e);
            if (! t.getProjectId() && o !== "testing") {
                return
            }
            if (a(o) && o === s) {
                return
            }
            const i = sap.ui.core.UIComponent.getRouterFor(this);
            let n;
            switch (o) {
                case "testing":
                    this.onTest();
                    break;
                case "gantt_relations": i.navTo("relationsMap", {});
                    break;
                case "workbench":
                    this.onBack();
                    break;
                case "gantt":
                    if (this._uiModel.getProperty("/ctrl/defaultApp")) {
                        i.navTo("projectGantt")
                    } else {
                        i.navTo("ganttAPP")
                    }
                    break;
                case "cap_gantt": i.navTo("capacityGantt", {});
                    break;
                case "res_gantt": i.navTo("resourceGantt", {});
                    break;
                case "VIEW_REP1":
                    const o = sap.ushell.Container.getService("CrossApplicationNavigation").hrefForExternal({
                        target: {
                            semanticObject: "noveco_proj_portal_fiori",
                            action: "project_review"
                        },
                        params: {
                            projectId: t.ProjectTree().getBindingInfo("rows").binding.getContextByIndex(0).getObject().ProjId
                        }
                    });
                    sap.m.URLHelper.redirect(window.location.href.split("#")[0] + o, true);
                    break;
                case "HISTORY":
                    let s = new sap.m.Dialog("idLogDialog", {
                        contentHeight: "100%",
                        title: "Forecast Change History",
                        type: "Standard",
                        resizable: false,
                        stretch: true,
                        content: new sap.ui.xmlfragment(this.getView().getId(), "com.noveco.pmwb.view.f.History", this),
                        beginButton: new sap.m.Button(
                            {
                                text: "OK",
                                press: function () {
                                    s.close()
                                }
                            }
                        ),
                        afterClose: function () {
                            s.destroy();
                            s = null
                        }
                    });
                    s.addStyleClass("historyDialog");
                    s.setModel(this._treeModel);
                    s.setModel(this.getOwnerComponent().getModel("i18n"), "i18n");
                    const a = this.byId(this.getView().getId() + "--idHistoryTable");
                    const r = this.byId(this.getView().getId() + "--idVarianTreeTable");
                    a.bindRows({path: "/history"});
                    const l = t.getTableColumns("HIST");
                    this._treeModel.setProperty("/historyColumns", l);
                    if (l.length !== 0) {
                        r.addCustomData(new sap.ui.core.CustomData({key: "profile", value: l[0].Variant}))
                    }
                    this.setTableColumns(l, "idHistoryTable", "NOVECO.UI5_PMWB_SRV.ForecastHistory", "historyColumns", a);
                    s.open();
                    const c = this.getOwnerComponent().getModel("mainModel");
                    c.read("/ForecastHistorySet", {
                        success: (
                            {results: e}
                        ) => {
                            e.map(function (e) {
                                const t = e => {
                                    let t = Math.floor(e / 1e3);
                                    let o = Math.floor(t / 60);
                                    let s = Math.floor(o / 60);
                                    t = t % 60;
                                    o = o % 60;
                                    s = s % 24;
                                    return `${
                                        s.toString().padStart(2, "0")
                                    }:${
                                        o.toString().padStart(2, "0")
                                    }:${
                                        t.toString().padStart(2, "0")
                                    }`
                                };
                                e.Sorter = e.Time.ms + e.ChangeDay.getTime();
                                e.Time = t(e.Time.ms)
                            });
                            e.sort(function e(t, o) {
                                if (t.Sorter<o.Sorter){return 1}if(t.Sorter>o.Sorter) {
                                    return -1
                                }
                                return 0
                            });
                            this._treeModel.setProperty("/history", e)
                        }
                    });
                    this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                        method: "GET",
                        urlParameters: {
                            Action: "GET",
                            Name: "GET",
                            Value: "LOG_TITLE"
                        },
                        success: (
                            {
                                results: e
                            },
                            t
                        ) => {
                            this._treeModel.setProperty("/historyTitle", e[0].Value)
                        }
                    });
                    break;
                default:
                    const d = e.getParameter("item").getKey();
                    this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                        method: "GET",
                        urlParameters: {
                            Action: "PREP_REPORT",
                            Name: "PREP_REPORT",
                            Value: d
                        },
                        success: (
                            {
                                results: e
                            },
                            o
                        ) => {
                            if (e[0].Value) {
                                const e = t.ProjectTree().getBindingInfo("rows").binding.getContextByIndex(0).getObject().ProjId;
                                n = `${
                                    t.getHostUrl()
                                }${e};L_CTRL-LOW=${d}`;
                                sap.m.URLHelper.redirect(n, true)
                            }
                        }
                    });
                    break
            }
        },
        setTableColumns: function (e, o, s, a, i, n) {
            const r = {
                oData: e,
                oModel: this._treeModel,
                tableId: o,
                metaTable: s,
                columnDataPath: a,
                oTable: i,
                bSave: n
            };
            t.setTableColumns(r, this.columnFactory.bind(this), this)
        },
        onPersoButtonPressed: function (e) {
            const o = e.getSource().getParent().data("persoId");
            if (this["_oTPC" + o]) {
                this["_oTPC" + o].openDialog(t.get_oTPC_dialog_params())
            } else if (o === "GanttProjectTable") {
                sap.ui.getCore().getEventBus().publish("menu", "PersoGantt", e)
            } else if (o === "idTreeTable") {
                sap.ui.getCore().getEventBus().publish("menu", "Perso", e)
            }
        },
        onPersoRestore: function (e) {
            const o = e.getSource().getParent().data("persoId");
            if (this["_oTPC" + o]) {
                t.onPersoRestore(this["_oTPC" + o])
            } else if (o === "GanttProjectTable") {
                sap.ui.getCore().getEventBus().publish("menu", "PersoRestoreGantt", e)
            } else if (o === "idTreeTable") {
                sap.ui.getCore().getEventBus().publish("menu", "PersoRestore", e)
            }
        },
        fnGanttSchedule: function (e) {
            sap.ui.getCore().getEventBus().publish("menu", "ganttSchedule", e)
        },
        fnReloadSimulation: function (e) {
            sap.ui.getCore().getEventBus().publish("menu", "ReloadSim", e)
        },
        columnFactory: function (e, o, s, a) {
            const i = s.name;
            const n = s.type;
            const l = s["sap:label"];
            const c = s["sap:visible"] !== "false" && ! o;
            const d = s.maxLength ? parseInt(s.maxLength, 10) : 10;
            let u = "5rem";
            switch (n) {
                case "Edm.String":
                    if (i === "Description" || i === "Ktext") {
                        u = "20rem"
                    } else if (d >= 15) {
                        u = "11rem"
                    } else if (d >= 7) {
                        u = "9rem"
                    } else if (d >= 6) {
                        u = "5rem"
                    } else {
                        u = "3rem"
                    }
                    break;
                case "Edm.Boolean": u = "3em";
                    break;
                default: u = "7em";
                    break
            }
            const p = new sap.ui.model.type.Date({pattern: "dd-MM-yyyy"});
            const h = () => {
                if (i === "Description" || i === "Ktext" || i === "POST1") {
                    const e = new sap.m.Label({
                        text: {
                            path: i
                        },
                        design: "{=${Type} === 'PD' || ${Type} === '00'  ? 'Bold' : 'Standard' }"
                    });
                    const t = new sap.ui.core.CustomData({key: "iconType", writeToDom: true, value: "{=${Type} === 'PD' ? 'PD' : ( ${Type} === 'PR' ? 'PR' : ( ${Type} === 'NP' ? 'NP' : ( ${Type} === 'NV' ? 'NV' : ( ${Type} === 'NE' ? 'NE' : 'OTHERS' ) )))}"});
                    const o = new sap.ui.core.Icon({
                        src: {
                            path: "Type",
                            formatter: function (e) {
                                let t;
                                switch (e) {
                                    case "00":
                                    case "PER":
                                    case "USR": t = "sap-icon://employee";
                                        break;
                                    case "PD": t = "sap-icon://extra/PD";
                                        break;
                                    case "PR": t = "sap-icon://extra/PR";
                                        break;
                                    case "NP": t = "sap-icon://extra/NP";
                                        break;
                                    case "NV": t = "sap-icon://extra/NV";
                                        break;
                                    case "WC": t = "sap-icon://group";
                                        break;
                                    case "WRK": t = "sap-icon://factory";
                                        break;
                                    case "NE": t = "sap-icon://screen-split-three";
                                        break;
                                    default: t = "sap-icon://document-text"
                                }
                                return t
                            }
                        },
                        color: {
                            path: "Type",
                            formatter: function (e) {
                                switch (e) {
                                    case "PD":
                                        return "#788DA1";
                                    case "PR":
                                        return "#ad7900";
                                    case "NP":
                                        return "#55824e";
                                    case "NV":
                                        return "#46a240";
                                    case "NE":
                                        return "#8bc288";
                                    case "WC":
                                        return "#788DA1";
                                    case "USR":
                                        return "#788DA1";
                                    case "WRK":
                                        return "#788DA1";
                                    case "PER":
                                    case "00:":
                                        return "#788DA1";
                                    case "ACT":
                                        return "#1394cb";
                                    default:
                                        return "#788DA1"
                                }
                            }
                        },
                        width: "30px",
                        visible: true,
                        customData: t
                    }).addStyleClass("fontIcon");
                    const s = new sap.m.HBox(a + "HBox1", {
                        items: [o, e]
                    });
                    return s
                } else if (i === "ExceptionIndicator") {
                    const e = new sap.ui.core.Icon({src: "{=${ExceptionIndicator} === '@5B@' ? 'sap-icon://circle-task-2' : ( ${ExceptionIndicator} === '@5C@' ? 'sap-icon://circle-task-2' : ( ${ExceptionIndicator} === '@1B@' ? 'sap-icon://alert' : ( ${ExceptionIndicator} === '@5D@' ? 'sap-icon://circle-task-2' : null )))}", color: "{=${ExceptionIndicator} === '@5B@' ? 'Positive' : ( ${ExceptionIndicator} === '@5C@' ? 'Negative' : ( ${ExceptionIndicator} === '@1B@' ? 'Negative' : ( ${ExceptionIndicator} === '@5D@' ? 'Critical' : 'Default' )))}", width: "15px", visible: true});
                    return e
                } else if (i === "EXCEPTION") {
                    const e = new sap.ui.core.Icon({src: "sap-icon://circle-task-2", color: "{=${EXCEPTION}.indexOf('@08')>=0 || ${Icon} === '@ED@' ? 'Positive' : ( ${EXCEPTION}.indexOf('@09')>=0 || ${Icon} === '@ED@' ? 'Critical' : ( ${EXCEPTION}.indexOf('@0A')>=0 || ${Icon} === '@ED@' ? 'Negative' : null ))}", width: "15px", visible: true}).addStyleClass("alignCenter");
                    return e
                } else if ((i === "Plfaz" || i === "Plsez") && a.indexOf("GanttProjectTable") !== -1) {
                    const e = new sap.m.DatePicker({
                        dateValue: "{" + i + "}",
                        editable: {
                            parts: [
                                {
                                    path: "/edit"
                                }, {
                                    path: "Plfaz"
                                }
                            ],
                            formatter: function (e, t) {
                                return e && t
                            }
                        }
                    });
                    return e
                }
                if (i === "SELECT_BOX") {
                    const e = new sap.m.CheckBox({
                        selected: {
                            path: i
                        },
                        select: function (e) {}
                    });
                    return e
                }
                return null
            };
            let g;
            if (["ExceptionIndicator", "CtcNegative", "Zeroed", "IconDetails"].includes(i)) {
                g = "Center"
            } else if (n ?. includes("Decimal")) {
                g = "End"
            } else {
                g = "Begin"
            }
            let m;
            if (n.includes("Decimal") && i !== "DeficitP") {
                m = t.floatType(2)
            } else if (n.includes("Decimal")) {
                m = t.floatType()
            } else if (n.includes("DateTime")) {
                m = p
            } else {
                m = new sap.ui.model.type.String
            }
            return new sap.ui.table.Column(a, {
                visible: c,
                grouped: false,
                sorted: false,
                sortProperty: false,
                filterProperty: false,
                showFilterMenuEntry: false,
                showSortMenuEntry: false,
                width: u,
                autoResizable: true,
                label: new sap.m.Label(
                    {text: l}
                ),
                template: h() || new r(
                    {
                        text: {
                            path: i,
                            type: m
                        },
                        wrapping: false,
                        disabled: {
                            path: "",
                            formatter: e => e ?. Type !== "PD" && e ?. Type !== "00" && ! e ?. PlanAllowed && ! a.includes("idHistory")
                        },
                        design: {
                            path: "Type",
                            formatter: e => e === "PD" || e === "00" ? "Bold" : "Standard"
                        }
                    }
                ),
                hAlign: g
            })
        }
    })
});
// # sourceMappingURL=app.controller.js.map
