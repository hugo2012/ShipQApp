sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "com/noveco/pmwb/utils/serverMessages",
    "com/noveco/pmwb/utils/Util",
    "sap/ui/core/Fragment",
    "com/noveco/pmwb/utils/constParam",
    "com/noveco/pmwb/utils/exportFile"
], function (e, t, o, s, n, i) {
    "use strict";
    return e.extend("com.noveco.pmwb.controller.baseController", {
        oRouter: function () {
            return this.getOwnerComponent().getRouter()
        },
        mainModel: function () {
            return this.getOwnerComponent().getModel("mainModel")
        },
        uiModel: function () {
            return this.getOwnerComponent().getModel("headerModel")
        },
        treeModel: function () {
            return this.getOwnerComponent().getModel("wbModel")
        },
        f4Model: function () {
            return this.getOwnerComponent().getModel("f4Model")
        },
        get18nText: function (e) {
            return this.getOwnerComponent().getModel("i18n").getResourceBundle().getText(e)
        },
        onExit: function () {
            clearInterval(this._ping)
        },
        setBackEndPing: function () {
            const e = function (e) {
                const t = URL.createObjectURL(new Blob([
                        "(", e.toString(), ")()"
                    ], {type: "application/javascript"})),
                    o = new Worker(t);
                URL.revokeObjectURL(t);
                return o
            };
            const t = e(function () {
                function e() {
                    postMessage("ping");
                    setTimeout(e, 1e4)
                }
                e()
            });
            t.onmessage = e => {
                this.mainModel().callFunction("/backendfunction", {
                    method: "GET",
                    urlParameters: {
                        Action: "CONNECTION",
                        Name: "CONNECTION",
                        Value: "X"
                    },
                    success: (e, t) => {
                        const s = this.uiModel().getProperty("/ctrl/connected");
                        if (e.results[0].Value === "X") {
                            if (! s) {
                                console.log("Status connected");
                                this.uiModel().setProperty("/ctrl/connected", true);
                                if (!this.byId("idConnect")) {
                                    return
                                }
                                this.byId("idConnect").setColor("#00b98f");
                                this.byId("idConnect").setSrc("sap-icon://connected")
                            }
                        } else if (s) {
                            console.log("Status disconnected");
                            o.setBusyTreePanel(false);
                            o.setBusyTabPanel(false);
                            this.uiModel().setProperty("/ctrl/connected", false);
                            sap.ui.getCore().getEventBus().publish("project", "reset", this);
                            sap.ui.getCore().getEventBus().publish("main", "updateHeader", this)
                        }
                    },
                    error: function (e) {}
                })
            };
            t.postMessage("start")
        },
        datePickerValidate: function (e, t = false) {
            const s = e.getSource();
            const n = e.getParameter("valid");
            if (! n) {
                if (t) {
                    s.setValue(o.dateToAbap(new Date));
                    o.showMsg("Invalid Date", "Error")
                }
                s.setValueState("Error")
            } else {
                s.setValueState("None");
                s.setValueStateText(null)
            }
            return n
        },
        formatConfigDate: function (e) {
            const t = sap.ui.core.format.DateFormat.getDateInstance({pattern: o.getDateFormat()});
            return e ? t.format(e) : null
        },
        exportTable: function (e, t, s) {
            const n = this.byId(s.tableId) || sap.ui.getCore().byId(s.tableId);
            if (n) {
                i.exportTable(n, o.getProjectId())
            }
        },
        exportToExcel: function (e) {
            const t = e.getSource().getParent().data("tableId") || e.getSource().data("tableId");
            if (! t) {
                return
            }
            const s = this.byId(t) || sap.ui.getCore().byId(t);
            if (s) {
                i.exportTable(s, o.getProjectId())
            } else {
                sap.ui.getCore().getEventBus().publish("menu", "exportExcel", {tableId: t})
            }
        },
        _resLoaded: function (e) {
            if (typeof e === "undefined") {
                return this.treeModel().getProperty("/resLoaded")
            }
            this.treeModel().setProperty("/resLoaded", e);
            return null
        },
        _capLoaded: function (e) {
            if (typeof e === "undefined") {
                return this.treeModel().getProperty("/capLoaded")
            }
            this.treeModel().setProperty("/capLoaded", e);
            return null
        },
        onRotate: function () {
            const e = this.uiModel().getProperty("/ui/position") === "Vertical" ? "Horizontal" : "Vertical";
            this.uiModel().setProperty("/ui/position", e)
        },
        onBack: function () {
            const e = this.oRouter();
            if (e.getHashChanger().getHash() !== "") {
                this._uiModel.setProperty("/ui/sideMenuItem", "workbench");
                e.navTo("workBench", {})
            } else {
                this.onCancel()
            }
        },
        onPageNavigation: function () {
            const e = this.oRouter();
            const t = this.treeModel();
            const s = e.oHashChanger.getHash();
            switch (s) {
                case "":
                    this.uiModel().setProperty("/ui/visible", true);
                    this.uiModel().setProperty("/ui/btnGantt", true);
                    this.uiModel().setProperty("/ui/btnResource", true);
                    this.uiModel().setProperty("/ui/persoId", "idTreeTable");
                    if (! o.getProjectId()) {
                        return
                    }
                    const e = o.ProjectTree();
                    t.setProperty("/firstTimeDataLoaded", true);
                    sap.ui.getCore().getEventBus().publish("Tab", "TabSelected", this);
                    sap.ui.getCore().getEventBus().publish("main", "updateModel", this);
                    e.setSelectedIndex(o.getTreeIndex());
                    break;
                case "ganttApp":
                case "project":
                    this.uiModel().setProperty("/ui/visible", false);
                    this.uiModel().setProperty("/ui/btnGantt", false);
                    this.uiModel().setProperty("/ui/btnResource", true);
                    this.uiModel().setProperty("/ui/relation", true);
                    this.uiModel().setProperty("/ui/persoId", "GanttProjectTable");
                    break;
                case "resource":
                case "capacity":
                    this.uiModel().setProperty("/ui/visible", false);
                    this.uiModel().setProperty("/ui/relation", false);
                    this.uiModel().setProperty("/ui/btnGantt", true);
                    this.uiModel().setProperty("/ui/btnResource", true);
                    this.uiModel().setProperty("/ui/persoId", "GanttProjectSimTable");
                    break;
                case "relations":
                    break
            }
        },
        onCancel: function () {
            this.saveDialog(() => {
                const e = this.mainModel();
                e.callFunction("/backendfunction", {
                    method: "GET",
                    urlParameters: {
                        Action: "USER_COMMANDS",
                        Name: "CLEAR",
                        Value: ""
                    },
                    success: (e, t) => {
                        sap.ui.getCore().getEventBus().publish("project", "reset", this);
                        const o = this.oRouter();
                        if (this._uiModel.getProperty("/ctrl/defaultApp")) {
                            o.navTo("workBench", {});
                            this._uiModel.setProperty("/ui/sideMenuItem", "workbench")
                        } else {
                            o.navTo("ganttAPP", {});
                            this._uiModel.setProperty("/ui/sideMenuItem", "gantt")
                        }
                        this.onPageNavigation()
                    },
                    error: function (e) {}
                })
            })
        },
        saveDialog: function (e) {
            if (this.uiModel().oData.toolBar.btnSave) {
                let t = new sap.m.Dialog("idSaveDialog", {
                    title: "Unsaved Changes",
                    type: "Message",
                    state: sap.ui.core.ValueState.Warning,
                    contentWidth: "345px",
                    contentHeight: "8.5rem",
                    content: new sap.m.Text(
                        {text: "Changed data will be lost.\n\nDo you want to save?", textAlign: "Center"}
                    ),
                    buttons: [
                        new sap.m.Button(
                            {
                                text: "Yes",
                                width: "6rem",
                                type: "Accept",
                                press: () => {
                                    this.save(e);
                                    t.close()
                                }
                            }
                        ),
                        new sap.m.Button(
                            {
                                text: "No",
                                width: "6rem",
                                type: "Reject",
                                press: () => {
                                    t.close();
                                    e()
                                }
                            }
                        ),
                        new sap.m.Button(
                            {
                                text: "Cancel",
                                width: "6rem",
                                type: "Ghost",
                                press: () => {
                                    t.close()
                                }
                            }
                        )
                    ],
                    afterClose: function () {
                        t.destroy();
                        t = null
                    }
                }).addStyleClass("sapUiSizeCompact").addStyleClass("intervalDialog").addStyleClass("saveDialog");
                t.open()
            } else {
                e()
            }
        },
        unlockProject: function () {
            this.mainModel().callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "USER_COMMANDS",
                    Name: "UNLOCK",
                    Value: ""
                },
                success: function (e, t) {}
            })
        },
        onEditPress: function (e) {
            const t = this.uiModel().oData.toolBar.chgMode ? "DISPLAY" : "CHANGE";
            const s = {
                Mode: t
            };
            this.mainModel().callFunction("/toggleMode", {
                method: "GET",
                urlParameters: s,
                success: (
                    {
                        flag: e
                    },
                    t
                ) => {
                    this.setChangeMode(e || o.editMode() && o.testMode());
                    this.projectHeader()
                },
                error: function (e) {}
            })
        },
        projectHeader: function (e) {
            if (typeof e === "boolean" && e) {
                const e = {
                    btnEdit: false,
                    btnSave: false,
                    btnOpen: true,
                    btnRecalc: false,
                    chgMode: false,
                    chgBtnIcon: "sap-icon://edit",
                    chgBtnText: "Change",
                    SalesOrdersTab: false,
                    PurchaseOrdersTab: false,
                    progressTab: false,
                    milestoneTab: false,
                    toolBarsActive: false,
                    cfgResoucePlan: false,
                    cfgCapacityPlan: false,
                    detCtcPlanTab: false,
                    riskManagementTab: false
                };
                this.uiModel().setProperty("/toolBar", e);
                this.uiModel().setProperty("/ctrl/edit", false);
                return
            }
            o.getProjHdr(this.mainModel(), this._uiModel)
        },
        setSaveDirtyFlag() {
            o.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X", null, function () {
                o.getProjHdr(this._mainModel, this._uiModel)
            }.bind(this))
        },
        setChangeMode: function (e) {
            const t = this.uiModel().oData.ui.projectTitle;
            this.uiModel().setProperty("/ctrl/edit", e);
            sap.ui.getCore().getEventBus().publish("Main", "EditToggle", {
                edit: o.editMode(!! e)
            });
            if (! e) {
                sap.ui.getCore().getEventBus().publish("Main", "DisplayClicked", this);
                this.uiModel().setProperty("/ui/projectTitle", t.replace(o.resText("S14"), o.resText("S13")))
            } else {
                sap.ui.getCore().getEventBus().publish("Main", "EditClicked", this);
                this.uiModel().setProperty("/ui/projectTitle", t.replace(o.resText("S13"), o.resText("S14")))
            } o.setAppSubTitle(this.uiModel().getProperty("/ui/projectTitle"))
        },
        onMenuButtonPress: function () {
            const e = this.byId("toolPage");
            e.setSideExpanded(! e.getSideExpanded())
        },
        onRecalculate: function (e) {
            const s = {
                Action: "RECALC",
                Name: "RECALC",
                Value: "X"
            };
            t.show("Recalculating...");
            this.mainModel().callFunction("/backendfunction", {
                method: "GET",
                urlParameters: s,
                success: (e, s) => {
                    o.saveTreeIndex(o.ProjectTree().getSelectedIndex());
                    this.refreshTree();
                    const n = o.getIconTabBar();
                    n ?. fireSelect();
                    t.hide();
                    console.log("close_dialog")
                },
                error: function (e) {
                    t.hide()
                }
            })
        },
        onSavePress: function (e) {
            this.save()
        },
        save: function (e) {
            const n = {
                Action: "SAVE",
                Name: "SAVE",
                Value: "X"
            };
            t.show("Saving Data");
            this.mainModel().callFunction("/backendfunction", {
                method: "GET",
                urlParameters: n,
                success: (n, i) => {
                    t.hide();
                    if (e) {
                        e();
                        return
                    }
                    if (n.results[0].messageType === "R") {
                        const e = JSON.parse(n.results[0].messageText);
                        this._treeModel.setProperty("/retTable", e.reduce(function (e, t) {
                            switch (t.TYPE) {
                                case "I": t.TYPE = "Information";
                                    break;
                                case "E": t.TYPE = "Error";
                                    break;
                                case "W": t.TYPE = "Warning";
                                    break;
                                case "S": t.TYPE = "Success";
                                    break;
                                default: t.TYPE = "Error"
                            }
                            e.push(t);
                            return e
                        }, []));
                        s.load({name: "com.noveco.pmwb.view.f.returnTable", controller: this}).then(e => {
                            this._oRetError = e;
                            this.getView().addDependent(this._oRetError);
                            this._oRetError.setModel(this._treeModel);
                            this._oRetError.open()
                        })
                    } else {
                        o.showMsg(n.results[0].messageText)
                    }
                    this.projectHeader();
                    const r = o.ProjectTree();
                    r.setSelectedIndex(o.getTreeIndex());
                    const a = o.getIconTabBar();
                    sap.ui.getCore().getEventBus().publish("action", "noTabReload", "noReload");
                    a ?. fireSelect();
                    this.setChangeMode(false)
                },
                error: function (e) {
                    t.hide()
                }
            })
        },
        fnFloat2: function () {
            return o.floatType(2)
        },
        fnFloat1: function () {
            return o.floatType(1)
        },
        fnFloat0: function () {
            return o.floatType(0)
        },
        formatNumber: function (e, t = 0) {
            const s = sap.ui.core.format.NumberFormat.getFloatInstance(o.floatType(t).oFormatOptions);
            return s.format(e)
        },
        getHistoryListIcon: function (e) {
            return n.treeIcon(e)
        },
        finalize: function () {
            t.hide();
            if (o.ProjectTree()) {
                o.ProjectTree().collapseAll()
            }
            this.setChangeMode(false);
            if (o.ProjectTree()) {
                o.ProjectTree().expandToLevel(2)
            }
            this.firstTimeDataLoaded = true;
            o.setGlobalVar("T1-ACTIVETAB", o.getNavigationKey(), this.getOwnerComponent().getModel("mainModel"));
            this.initKeyFigures();
            this.getBackEndTableSettings("/ColumnSet", "columns");
            this.getBackEndTableSettings("/LtdxtSet", "variants", () => {
                sap.ui.getCore().getEventBus().publish("settings", "Init", this);
                sap.ui.getCore().getEventBus().publish("ProjectReset", "Open", this);
                this._resLoaded(false);
                this._capLoaded(false)
            });
            this.fetchTreeData()
        },
        postOpenDialogAction: function (e, s) {
            let n = {
                ... s,
                proj: e
            } || {};
            n.Pspid = e;
            t.show("Loading Data");
            function i() {
                this.mainModel().callFunction("/openProject", {
                    method: "GET",
                    urlParameters: {
                        Parameter: JSON.stringify(n)
                    },
                    success: t => {
                        if (t.PspidExt.length === 0) {
                            this.onCancel();
                            return
                        }
                        if (n) {
                            n.proj = e
                        } else {
                            n = {}
                        } n.Pspid = e;
                        let s = t.Title;
                        s = s.slice(0, s.indexOf("-")) + o.resText("S13") + " " + s.slice(s.indexOf("-"));
                        this.uiModel().setProperty("/ui/projectTitle", t.PspidExt + " " + s);
                        this.uiModel().setProperty("/ui/projectAvatar", t.User);
                        o.setCurrency(t.Currency || "USD");
                        o.setAppSubTitle(this.uiModel().getProperty("/ui/projectTitle"));
                        const i = t.Status;
                        if (i === "@1B@") {
                            this.openDataRecalcDialog()
                        }
                        console.log("openProject");
                        this.finalize.call(this)
                    }
                })
            }
            this.mainModel().callFunction("/openDialogPost", {
                method: "GET",
                urlParameters: {
                    Parameter: JSON.stringify(n)
                },
                success: e => {
                    if (! e.PostDialog) {
                        return
                    }
                    i.call(this)
                }
            })
        },
        getOPFormData: function (e) {
            const t = this.mainModel();
            if (e) {
                t.read("/ProjectSet", {
                    success: e => {
                        this.f4Model().setProperty("/project_pick", e.results)
                    },
                    error: function () {}
                })
            }
        },
        setOPFilter: function () {
            this.oOpenPrjCtrl.getById("inputProject").setValue("");
            this.oOpenPrjCtrl.getById("inputWBS").setValue("");
            this.oOpenPrjCtrl.getById("inputPlanningDate").setValue("");
            this.oOpenPrjCtrl.getById("inputPersResp").setValue("");
            const e = [];
            e.push(new sap.ui.model.Filter("Type", sap.ui.model.FilterOperator.EQ, "2"));
            sap.ui.getCore().byId("idOpenFragment--idProjectListTable").getBinding("rows").filter(e)
        },
        initKeyFigures: function () {
            const e = this.mainModel();
            e.callFunction("/getKpiKeyFig", {
                method: "GET",
                urlParameters: {
                    type: "PERVIEW_KF"
                },
                success: (e, t) => {
                    this.treeModel().setProperty("/kpi_params", e.results)
                }
            })
        },
        loadProjectData: function (e, t) {
            if (this._oPopover) {
                this._oPopover.close();
                this._oPopover.destroy();
                this._oPopover = null
            }
            this.postOpenDialogAction(e, t)
        },
        getBackEndTableSettings: function (e, t, s) {
            const n = this.getOwnerComponent().getModel("mainModel");
            n.read(e, {
                success: e => {
                    o.setAbapToUiTableSetings(t, e.results);
                    if (s) {
                        s()
                    }
                }
            })
        },
        setupTable: function (e, t, o) {
            e.bindRows({
                path: t,
                parameters: {
                    arrayNames: ["nodes"]
                }
            });
            if (o) {
                e.setModel(o)
            }
        },
        refreshTree: function () {
            this.fetchTreeData();
            this.projectHeader()
        },
        fetchTreeData: function (e = false) {
            o.setBusyTreePanel(true);
            o.setBusyTabPanel(true);
            const t = this.mainModel();
            t.read("/ProjectNodeSet", {
                success: e => {
                    o.setBusyTreePanel(false);
                    o.setBusyTabPanel(false);
                    if (e.results.length === 0) {
                        return
                    }
                    const t = o.jsonDecimalConversion(e.results, "NOVECO.UI5_PMWB_SRV.ProjectNode");
                    this.treeModel().setProperty("/oData", e.results);
                    const s = o.buildTree(t, "Id", "ParentId", "000000");
                    this.treeModel().setProperty("/treePath", o.getChildren(s, "/rows/nodes/0"));
                    this.treeModel().setProperty("/rows", s);
                    this.projectHeader();
                    if (this.firstTimeDataLoaded) {
                        o.ProjectTree().setSelectedIndex(0);
                        o.setGlobalVar("GV_RES_RELOAD", "X");
                        o.setGlobalVar("GV_CAP_RELOAD", "X");
                        this.firstTimeDataLoaded = false;
                        sap.ui.getCore().getEventBus().publish("gantt", "Init", this.treeModel())
                    } else {
                        o.ProjectTree().setSelectedIndex(o.getTreeIndex())
                    }
                },
                error: () => {
                    o.setBusyTabPanel(false);
                    o.setBusyTreePanel(false)
                }
            })
        },
        fetchCalendarData: function (e, t, o) {
            this.mainModel().callFunction("/getFactoryCalendar", {
                method: "GET",
                urlParameters: {
                    startDate: t,
                    endDate: o
                },
                success: t => {
                    const o = t.results.reduce(function (e, t) {
                        const o = new Date(t.Date);
                        const s = t.Date.replaceAll("-", "");
                        e.push({
                            Start: s + "000000",
                            oStart: o,
                            oEnd: o,
                            Finish: s + "235999"
                        });
                        return e
                    }, []);
                    e.setProperty("/calendar", o.slice(0, 365))
                }
            })
        },
        handleDlgConfirmWbs: function (e) {
            const t = e.getSource()._getPage1().getContent()[0].getContent()[1].getItems()[0].getProperty("value"),
                o = e.getSource()._getPage1().getContent()[0].getContent()[1].getItems()[1].getProperty("value");
            s.byId("idOpenFragment", "inputWBS").setValue(t);
            this.f4Model().setProperty("/toRange", o, true);
            if (o === "" || ! o) {
                s.byId("idOpenFragment", "idRangeActiveIcon").setVisible(false)
            } else {
                s.byId("idOpenFragment", "idRangeActiveIcon").setVisible(true);
                s.byId("idOpenFragment", "idRangeActiveIcon").setTooltip("Range: " + t + " - " + o)
            }
        },
        openDataRecalcDialog: function () {
            this.confirmRefreshDialog = new sap.m.Dialog({
                icon: sap.ui.core.IconPool.getIconURI("message-information"),
                title: "Recalculate?",
                content: [new sap.m.VBox(
                        {
                            items: [
                                new sap.m.Text(
                                    {
                                        text: o.resText("P50").split(".")[0] + "."
                                    }
                                ),
                                new sap.m.Text(
                                    {
                                        text: o.resText("P50").split(".")[1]
                                    }
                                )
                            ]
                        }
                    )],
                type: sap.m.DialogType.Message,
                buttons: [
                    new sap.m.Button(
                        {
                            text: "Yes",
                            press: () => {
                                this.onRecalculate();
                                this.confirmRefreshDialog.close()
                            }
                        }
                    ),
                    new sap.m.Button(
                        {
                            text: "No",
                            press: () => {
                                this.confirmRefreshDialog.close()
                            }
                        }
                    )
                ]
            }).addStyleClass("sapUiSizeCompact").addStyleClass("intervalDialog");
            this.confirmRefreshDialog.open()
        },
        onCommentsPress: function (e) {
            const t = this.getOwnerComponent().getModel("mainModel");
            if (!this._dialog) {
                this._dialog = new sap.m.Dialog({
                    id: e.getSource().data("Name"),
                    title: "Comments",
                    type: "Standard",
                    resizable: false,
                    stretch: true,
                    content: new sap.ui.xmlfragment(this.getView().getId(), "com.noveco.pmwb.view.f.Comments", this),
                    beginButton: new sap.m.Button(
                        {
                            text: "OK",
                            type: "Accept",
                            press: () => {
                                this._dialog.close()
                            }
                        }
                    ),
                    afterClose: () => {
                        this._dialog.destroy();
                        this._dialog = null
                    }
                }).addStyleClass("medSizeDialog").addStyleClass("intervalDialog").addStyleClass("maxTextHeight");
                this._dialog.setModel(this._oModel);
                this._dialog.setModel(this.getOwnerComponent().getModel("i18n"), "i18n");
                const t = this.byId(this.getView().getId() + "--idCommentsTable");
                const s = this.byId(this.getView().getId() + "--idVarianTreeTable");
                t.bindRows({path: "/comments"});
                t.attachBrowserEvent("dblclick", function (e) {
                    const t = e.target.value;
                    if ($(e.target.parentElement).hasClass("dblClick") || $(e.target.parentElement.parentElement).hasClass("dblClick")) {
                        let e = new sap.m.Dialog({
                            title: "Comments",
                            type: "Message",
                            resizable: true,
                            draggable: true,
                            contentWidth: "900px",
                            content: [new sap.m.TextArea("DialogTextarea", {
                                    width: "100%",
                                    value: t,
                                    growing: true,
                                    editable: false,
                                    rows: 15
                                })],
                            endButton: new sap.m.Button(
                                {
                                    text: "OK",
                                    type: "Accept",
                                    press: function () {
                                        e.close()
                                    }
                                }
                            ),
                            afterClose: function () {
                                e.destroy();
                                e = null
                            }
                        }).addStyleClass("sapUiSizeCompact").addStyleClass("intervalDialog");
                        e.open()
                    }
                });
                const n = e.getParameter("id").indexOf("idForecast") > 0 ? "CMNT" : "CMMD";
                const i = o.getTableColumns(n);
                const r = "idCommentsTable";
                this.byId("idCommentToolbar").addCustomData(new sap.ui.core.CustomData({key: "persoId", value: r}));
                this.setTableColumns(i, r, "NOVECO.UI5_PMWB_SRV.ForecastComments", "columns_comm", t);
                s.addCustomData(new sap.ui.core.CustomData({key: "profile", value: i[0].Variant}))
            }
            t.read("/ForecastCommentsSet", {
                success: e => {
                    this._oModel.setProperty("/comments", e.results)
                }
            });
            this._dialog.open()
        },
        onSelectProfile: function (e, t, s) {
            let n,
                i,
                r;
            if (t === "HIST") {
                n = this.getView().getId() + "--idHistoryTable";
                i = "NOVECO.UI5_PMWB_SRV.ForecastHistory";
                r = "historyColumns"
            } else if (t === "PRJT") {
                n = "idTreeTable";
                i = "NOVECO.UI5_PMWB_SRV.ProjectNode";
                r = "columns"
            } else {
                return
            }
            const a = e;
            this.getOwnerComponent().getModel("mainModel").callFunction("/getProfile", {
                method: "GET",
                urlParameters: {
                    report: "/NOVECO/EPM_WORKBENCH",
                    handle: t,
                    variant: a
                },
                success: e => {
                    this._treeModel.setProperty("/" + r, o.sortColumns(e.results));
                    this.setTableColumns(e.results, n, i, r, s.byId(n))
                }
            })
        },
        closeRetDialog: function () {
            console.log("close");
            if (this._oRetError) {
                this._oRetError.close();
                this._oRetError.destroy();
                this._oRetError = undefined
            }
        },
        onPersoButtonPressed: function (e) {
            const t = e.getSource().getParent().data().persoId;
            if (this["_oTPC" + t]) {
                this["_oTPC" + t].openDialog(o.get_oTPC_dialog_params())
            }
        },
        onPersoRestore: function (e) {
            const t = e.getSource().getParent().data().persoId;
            if (this["_oTPC" + t]) {
                o.onPersoRestore(this["_oTPC" + t])
            }
        },
        onTest: function () {
            sap.ui.getCore().createComponent({
                name: "com.noveco.ProjectSelectScreen",
                url: "/sap/bc/ui5_ui5/noveco/projectselsrc",
                async: true,
                componentData: {
                    startupParameters: {
                        loadForm: "form",
                        report: "/NOVECO/SELECT_PROJECTS"
                    }
                },
                manifest: true
            }).then(e => {
                if (!this._selectionScreenDialog) {
                    this._selectionScreenDialog = new sap.m.Dialog("idSSDialog", {
                        contentHeight: "100%",
                        title: this.get18nText("labelSelectProject"),
                        type: "Standard",
                        resizable: false,
                        draggable: true,
                        stretch: false,
                        content: new sap.ui.xmlfragment("selectScreen", "com.noveco.pmwb.view.f.selectionScreen", this),
                        beginButton: new sap.m.Button(
                            {
                                text: this.get18nText("labelOk"),
                                type: "Accept",
                                press: () => {
                                    Promise.all([s.byId("selectScreen", "appContainer").getComponentInstance().getAggregation("rootControl").getController().createVariant()]).then(e => {
                                        this.selectionScreen(e);
                                        this._selectionScreenDialog.close()
                                    })
                                }
                            }
                        ),
                        endButton: new sap.m.Button(
                            {
                                text: this.get18nText("labelCancel"),
                                type: "Reject",
                                press: () => {
                                    this._selectionScreenDialog.close()
                                }
                            }
                        ),
                        afterClose: () => {
                            this._selectionScreenDialog.destroy();
                            this._selectionScreenDialog = null
                        }
                    })
                }
                this._selectionScreenDialog.addStyleClass("selectScreenDialog");
                this._selectionScreenDialog.open();
                s.byId("selectScreen", "appContainer").setComponent(e)
            }).catch(e => {
                jQuery.sap.log.error(e)
            })
        },
        selectionScreen: function (e) {
            const t = e[0].params;
            const s = e[0].texpr;
            if (! t.find(e => e.selname === "CN_PROJN") && ! t.find(e => e.selname === "CN_PSPNR") && ! t.find(e => e.selname === "CN_NETNR")) {
                return
            }
            this.getOwnerComponent().getModel("mainModel").callFunction("/getProjListFromVariant", {
                urlParameters: {
                    JsonVariant: JSON.stringify(t),
                    JsonTexpr: JSON.stringify(s)
                },
                success: e => {
                    const t = o.buildTree(e.results, "Id", "Parent", "000000");
                    this._treeModel.setProperty("/selProjRows", t)
                }
            })
        }
    })
});
// # sourceMappingURL=baseController.js.map
