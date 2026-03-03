sap.ui.define([
    "com/noveco/pmwb/controller/baseController",
    "../utils/Util",
    "sap/ui/model/Filter",
    "../utils/serverMessages",
    "com/noveco/pmwb/custom/Input",
    "../utils/persoUtils",
    "../utils/constParam",
    "sap/ui/core/Fragment",
    "sap/m/MessageBox"
], function (e, t, s, o, n, i, a, l, r) {
    "use strict";
    return e.extend("com.noveco.pmwb.controller.Forecast", {
        onInit: function () {
            sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onTabSelected, this);
            sap.ui.getCore().getEventBus().subscribe("Main", "RefreshForecast", this.onRefreshForecast, this);
            sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
            sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
            sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
            sap.ui.getCore().getEventBus().subscribe("Main", "EditToggle", this.editToggle, this);
            this._oModel = new sap.ui.model.json.JSONModel;
            this._uiModel = this.getOwnerComponent().getModel("headerModel");
            this._f4Model = new sap.ui.model.json.JSONModel;
            this._f4Model.setSizeLimit(1e4);
            this.getView().setModel(this._oModel);
            this.getView().setModel(this._uiModel, "header");
            this.getView().setModel(this._f4Model, "f4Model");
            this._uiModel.setProperty("/fcastTab", {});
            const e = this.byId("idTableForecast");
            e.bindRows({
                path: "/rows",
                parameters: {
                    arrayNames: ["nodes"]
                }
            });
            e.getModel().setProperty("/edit", false);
            e.attachBrowserEvent("keydown", function (e) {
                t.mapEnterToF2(e)
            });
            this.initPoFragment();
            this._perso_loaded = false
        },
        onExit: function () {
            sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onTabSelected, this);
            sap.ui.getCore().getEventBus().unsubscribe("Main", "RefreshForecast", this.onRefreshForecast, this);
            sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
            sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
            sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this)
        },
        editToggle: function (e, s, o) {
            if (t.navigationCheck("TAB_FORECAST")) {
                const e = this._oModel.getProperty("/oData") && !!this._oModel.getProperty("/oData").find(e => e.RcAllocExists);
                if (e && o.edit) {
                    const e = this.getOwnerComponent().getModel("i18n").getResourceBundle();
                    t.showMsg(e.getText("ResourceAllocationExists"), "Warning")
                }
                this.setChangeMode(o.edit)
            }
        },
        layoutInit: function (e) {
            this._oModel.setProperty("/profiles", t.getTableVariants());
            this.setTableColumns(t.getTableColumns("PO01"), "idTablePO", "NOVECO.UI5_PMWB_SRV.Commitments", "columns_po", this._poTable);
            const s = t.getTableColumns("PO01")[0] ? t.getTableColumns("PO01")[0].Variant : null;
            const o = sap.ui.core.Fragment.byId("fragmentPO", "idVariantTablePO");
            t.defaultProfile(o, s, this)
        },
        onReset: function () {
            const e = ["columns_po", "columns"];
            if (this._dialog) {
                this._dialog.destroy();
                this._dialog = null
            }
            t.resetModel(this._oModel, e);
            this._saved = null
        },
        initPoFragment: function () {
            if (!this._poFragment) {
                l.load({id: "fragmentPO", name: "com.noveco.pmwb.view.f.ForecastPO", controller: this}).then(function (e) {
                    this._poFragment = e;
                    this._poFragment.setModel(this._oModel);
                    this._poFragment.setModel(this._uiModel, "header");
                    this._poTable = sap.ui.core.Fragment.byId("fragmentPO", "idTablePO");
                    this._poTable.bindRows({
                        path: "/rows_po",
                        parameters: {
                            arrayNames: ["nodes"]
                        }
                    })
                }.bind(this))
            }
        },
        onDDSelectionChange: function (e) {
            this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "CUR_TYPE",
                    Name: e.getSource().data("FieldName"),
                    Value: e.getSource().getSelectedKey()
                },
                success: function (e) {
                    Promise.all([this.commitPromise()]).then(function (e) {
                        t.setBusyTabPanel(false)
                    })
                }.bind(this)
            })
        },
        onOpenNew: function (e) {
            this.byId("idRollUp").setPressed(false);
            this.byId("idFilterOn").setPressed(false);
            const o = this.getOwnerComponent().getModel("mainModel");
            const n = [];
            n.push(new s("TableName", sap.ui.model.FilterOperator.EQ, "CELM"));
            o.read("/ColumnSet", {
                filters: n,
                success: function (e) {
                    const s = t.sortColumns(e.results);
                    this.setTableColumns(s, "idTableForecast", "NOVECO.UI5_PMWB_SRV.Forecast", "columns", this.byId("idTableForecast"));
                    t.defaultProfile("idVarianTableForecast", s[0].Variant, this)
                }.bind(this),
                error: function () {}
            });
            this.f4_data()
        },
        onOpenPopover: function (e) {
            let t;
            const o = e.getParameter("id");
            if (o.includes("TableForecast")) {
                t = "CELM"
            } else if (o.includes("TablePO")) {
                t = "PO01"
            } else if (o.includes("idVarianTreeTable")) {
                t = "CMNT"
            } else {
                return
            }
            const n = [];
            n.push(new s("Handle", sap.ui.model.FilterOperator.EQ, t));
            i.onOpenPopover(e, this, n)
        },
        onSelectProfile: function (e, s) {
            let o,
                n,
                i;
            if (s === "CELM") {
                o = "idTableForecast";
                n = "NOVECO.UI5_PMWB_SRV.Forecast";
                i = "columns"
            } else if (s === "PO01") {
                o = "idTablePO";
                n = "NOVECO.UI5_PMWB_SRV.Commitments";
                i = "columns_po"
            } else if (s === "CMNT") {
                o = "idCommentsTable";
                n = "NOVECO.UI5_PMWB_SRV.ForecastComments";
                i = "columns_comm"
            } else {
                return
            }
            const a = e;
            this.getOwnerComponent().getModel("mainModel").callFunction("/getProfile", {
                method: "GET",
                urlParameters: {
                    report: "/NOVECO/EPM_WORKBENCH",
                    handle: s,
                    variant: a
                },
                success: function (e, s) {
                    const a = t.sortColumns(e.results);
                    this.setTableColumns(a, o, n, i, this.byId(o))
                }.bind(this),
                error: function (e) {}
            })
        },
        onCommentDialog: function (e, t) {
            let s,
                o,
                n;
            if (typeof e === "object") {
                o = e.getSource().getId();
                const t = sap.ui.getCore().byId(o);
                s = t.getProperty("value");
                n = e.getSource().getParent().getId().includes("idCommentsTable")
            } else {
                o = e;
                s = t
            }
            const i = ! n && this.getView().getModel().getProperty("/edit");
            const a = new sap.m.Dialog({
                title: "Edit Comments",
                type: "Message",
                contentWidth: "900px",
                resizable: true,
                draggable: true,
                content: [new sap.m.TextArea("confirmDialogTextarea", {
                        width: "100%",
                        placeholder: "Add note (optional)",
                        value: s,
                        growing: true,
                        rows: 15,
                        editable: i
                    })],
                beginButton: new sap.m.Button(
                    {
                        text: "Ok",
                        type: "Accept",
                        press: function () {
                            const e = sap.ui.getCore().byId("confirmDialogTextarea").getValue();
                            sap.ui.getCore().byId(o).fireChange({newValue: e});
                            a.close()
                        }
                    }
                ),
                ... i ? {
                    endButton: new sap.m.Button(
                        {
                            text: "Cancel",
                            type: "Reject",
                            press: () => a.close()
                        }
                    )
                } : {},
                afterClose: function () {
                    a.destroy()
                }
            }).addStyleClass("sapUiSizeCompact").addStyleClass("intervalDialog").addStyleClass("maxTextHeight");
            a.open()
        },
        onForcastSelect: function (e) {
            const t = this.byId("idTableForecast");
            const s = t.getSelectedIndices();
            const o = s.reduce(function (e, s) {
                if (! t.getBinding("rows").getContextByIndex(s).getObject().Objnr) {
                    return e
                }
                e.Objnr.push(t.getBinding("rows").getContextByIndex(s).getObject().Objnr);
                e.Kstar.push(t.getBinding("rows").getContextByIndex(s).getObject().Kstar);
                return e
            }, {
                Objnr: [],
                Kstar: []
            });
            this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "INDEX_CHANGE",
                    Name: "FCAST",
                    Value: JSON.stringify(o)
                },
                success: function (e, t) {}
            })
        },
        onRefreshForecast: function (e) {
            this.fillTable();
            this.getOwnerComponent().getModel("mainModel").submitChanges({success: this._successOnSubmitChanges(this)})
        },
        onTabSelected: function (e, s, o) {
            if (! o || ! t.navigationCheck("TAB_FORECAST")) {
                return
            }
            t.setGlobalVar("T1-ACTIVETAB", "TAB_FORECAST", this.getOwnerComponent().getModel("mainModel"));
            this.setChangeMode(t.editMode());
            this.fillTable();
            this.byId("idTableForecast").clearSelection()
        },
        onTreeRowSelected: function (e, s, o) {
            if (! o || ! t.navigationCheck("TAB_FORECAST")) {
                return
            }
            this.fillTable();
            this.byId("idTableForecast").clearSelection()
        },
        fillTable: function (e = false) {
            const s = this.getOwnerComponent().getModel("mainModel");
            const o = new Promise(function (e, o) {
                s.read("/ForecastTabSet", {
                    success: function (s) {
                        let o;
                        this._oModel.setProperty("/oData", s.results);
                        if (this.byId("idFilterOn").getPressed()) {
                            o = s.results.filter(e => e.Acpos !== "OVERHEAD")
                        } else {
                            o = s.results
                        }
                        this.buildTableData();
                        const n = this.byId("idRollUp").getPressed();
                        if (! n) {
                            this._oModel.setProperty("/rows", t.doGroup1(["Posid"], o, this._oModel.oData.columns))
                        } else {
                            this._oModel.setProperty("/rows", t.doGroup1(["Acpos"], o, this._oModel.oData.columns))
                        }
                        this.showHideFields();
                        e(true)
                    }.bind(this),
                    error: function () {
                        t.setBusyTabPanel(false);
                        o(true)
                    }
                })
            }.bind(this));
            Promise.all([o, this.commitPromise(e)]).then(function (e) {
                t.setBusyTabPanel(false)
            })
        },
        onTogglePurchaseOder: function (e) {
            this._poButtonSet = this.byId("idPOForecast").getPressed();
            if (this._poButtonSet) {
                if (this.byId("idSplitter").getContentAreas().length === 1) {
                    this.byId("idSplitter").addContentArea(this._poFragment)
                }
            } else {
                this.byId("idSplitter").removeContentArea(this._poFragment)
            }
        },
        commitPromise: function (e = false) {
            const s = this.getOwnerComponent().getModel("mainModel");
            return new Promise(function (o, n) {
                if (e) {
                    o(true)
                }
                s.read("/CommitmentsSet", {
                    success: function (e) {
                        if (e.results.length === 0 || !this._uiModel.getProperty("/toolBar/showPoList")) {
                            this._uiModel.setProperty("/fcastTab/poVisible", false);
                            this.byId("idSplitter").removeContentArea(this._poFragment)
                        } else {
                            this._uiModel.setProperty("/fcastTab/poVisible", true);
                            if (this.byId("idPOForecast").getPressed() && this.byId("idSplitter").getContentAreas().length === 1) {
                                this.byId("idSplitter").addContentArea(this._poFragment)
                            } else if (!this.byId("idPOForecast").getPressed() && this.byId("idSplitter").getContentAreas().length === 2) {
                                this.byId("idSplitter").removeContentArea(this._poFragment)
                            }
                        }
                        this.commitDataLoaded = true;
                        this._oModel.setProperty("/rows_po", t.doGroup1(["Posid"], e.results, this._oModel.oData.columns_po));
                        o(true)
                    }.bind(this),
                    error: function () {
                        t.setBusyTabPanel(false);
                        n(true)
                    }
                })
            }.bind(this))
        },
        buildTableData: function (e) {
            return this._oModel.oData.oData.map(function (e) {
                switch (e.ExceptionIndicator) {
                    case "@5B@": e.ExceptionIndicator = "Success";
                        e.ExpectionIcon = "sap-icon://circle-task-2";
                        break;
                    case "@1B@": e.ExceptionIndicator = "Error";
                        e.ExpectionIcon = "sap-icon://alert";
                        break;
                    case "@5C@": e.ExceptionIndicator = "Error";
                        e.ExpectionIcon = "sap-icon://circle-task-2";
                        break;
                    case "@5D@": e.ExceptionIndicator = "Warning";
                        e.ExpectionIcon = "sap-icon://circle-task-2";
                        break;
                    default: e.ExceptionIndicator = "None";
                        e.ExpectionIcon = null
                }
            })
        },
        onButtonPressed: function (e) {
            this.fillTable(true);
            const t = this.byId("idTableForecast");
            const s = [];
            s.push(new sap.ui.model.Filter("Katyp", sap.ui.model.FilterOperator.NE, "41"));
            s.push(new sap.ui.model.Filter("_sumRow", sap.ui.model.FilterOperator.EQ, true));
            const o = new sap.ui.model.Filter({filters: s, and: false});
            if (this.byId("idFilterOn").getId() === e.getParameter("id")) {
                if (e.getParameter("pressed")) {
                    t.getBinding("rows").filter(o)
                } else {
                    const e = t.getColumns();
                    for (const s of e) {
                        t.filter(s, null)
                    }
                    t.getBinding("rows").filter([], "Application")
                }
            }
        },
        setChangeMode: function (e) {
            this.getView().getModel().setProperty("/edit", e)
        },
        handleValueHelp: function (e) {
            const t = e.getSource().getValue();
            this.inputId = e.getSource().getId();
            if (!this._valueHelpDialog) {
                this._valueHelpDialog = sap.ui.xmlfragment("com.noveco.pmwb.view.f.ce_f4_dialog", this);
                this.getView().addDependent(this._valueHelpDialog);
                this._valueHelpDialog.setModel(this._f4Model)
            }
            this._f4Model.setProperty("/items", this._f4Model.getProperty(e.getSource().data() ?. src));
            this._valueHelpDialog.getBinding("items").filter([new s("key", sap.ui.model.FilterOperator.Contains, t)]);
            this._valueHelpDialog.open(t)
        },
        _handleValueHelpSearch: function (e) {
            const t = e.getParameter("value");
            const o = new s("key", sap.ui.model.FilterOperator.Contains, t);
            e.getSource().getBinding("items").filter([o])
        },
        _handleValueHelpClose: function (e) {
            const t = e.getParameter("selectedItem");
            if (t) {
                const s = this.byId(this.inputId);
                s.setValue(t.getTitle());
                if (this.inputId.includes("inputValCat")) {
                    this.valCatChange(e)
                }
            }
            e.getSource().getBinding("items").filter([])
        },
        handleValueHelp_type: function (e) {
            const t = e.getSource().getValue();
            this.inputIdType = e.getSource().getId();
            if (!this._valueHelpDialog_type) {
                this._valueHelpDialog_type = sap.ui.xmlfragment("com.noveco.pmwb.view.f.ce_f4_type_dialog", this);
                this.getView().addDependent(this._valueHelpDialog_type)
            }
            this._valueHelpDialog_type.getBinding("items").filter([new s("Ktopl", sap.ui.model.FilterOperator.Contains, t)]);
            this._valueHelpDialog_type.open(t)
        },
        _handleValueHelpSearch_type: function (e) {
            const t = e.getParameter("value");
            const o = new s("Ktopl", sap.ui.model.FilterOperator.Contains, t);
            e.getSource().getBinding("items").filter([o])
        },
        _handleValueHelpClose_type: function (e) {
            const t = e.getParameter("selectedItem");
            if (t) {
                const e = this.byId(this.inputIdType);
                e.setValue(t.getTitle())
            }
            e.getSource().getBinding("items").filter([])
        },
        addCostElement: function (e) {
            this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "FCAST_COST_ADD",
                    Name: "FCAST_COST_ADD",
                    Value: e
                },
                success: function (e, t) {
                    this.fillTable()
                }.bind(this)
            })
        },
        onAddButtonPress: function (e) {
            this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "FCAST_POSITION_CHECK",
                    Name: "FCAST_POSITION_CHECK",
                    Value: "X"
                },
                success: e => {
                    if (e.results[0].Value === "ERROR") {
                        return
                    }
                    const t = e.results[0] ?. Name.includes("ACPOS");
                    const s = e.results[0] ?. Name.includes("RES");
                    const o = e.results[0] ?. Name.includes("KSTAR");
                    this._f4Model.setProperty("/visible", {
                        acpos: t,
                        res: s,
                        kstar: o
                    });
                    const n = new sap.m.Dialog({
                        id: "idAddCost",
                        contentWidth: "500px",
                        title: this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("screen-AddNewCostingLine"),
                        type: "Standard",
                        resizable: false,
                        stretch: false,
                        content: new sap.ui.xmlfragment(this.getView().getId(), "com.noveco.pmwb.view.f.AddCostElement", this),
                        beginButton: new sap.m.Button(
                            {
                                text: "OK",
                                press: () => {
                                    const e = this._f4Model.getProperty("/visible");
                                    const t = e.kstar ? this.byId(this.getView().getId() + "--inputCostElement").getValue() : null;
                                    const s = e.acpos ? this.byId(this.getView().getId() + "--inputValCat").getValue() : null;
                                    const o = e.res ? this.byId(this.getView().getId() + "--inputResName").getValue() : null;
                                    if (t || s || o) {
                                        this.addCostElement(JSON.stringify({kstar: t, acpos: s, resName: o}))
                                    }
                                    n.close()
                                }
                            }
                        ),
                        endButton: new sap.m.Button(
                            {
                                text: "Cancel",
                                press: function () {
                                    n.close()
                                }
                            }
                        ),
                        afterClose: function () {
                            n.destroy()
                        }
                    });
                    n.setModel(this._f4Model);
                    const i = this.getOwnerComponent().getModel("mainModel");
                    i.read("/CostElementsSet", {
                        success: (
                            {results: e}
                        ) => {
                            this._f4Model.setProperty("/cost", e.map(e => ({
                                ... e,
                                key: e.Kstar,
                                value: e.Ktext
                            })))
                        },
                        error: function () {}
                    });
                    i.read("/f4acposSet", {
                        success: (
                            {results: e}
                        ) => {
                            this._f4Model.setProperty("/valcat", e.map(e => ({
                                ... e,
                                key: e.acpos,
                                value: e.ktext
                            })))
                        },
                        error: function () {}
                    });
                    this._f4Model.setProperty("/resname", []);
                    n.open()
                },
                error: function (e) {}
            })
        },
        valCatChange: function (e) {
            this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "SET_GLOBAL_VAR",
                    Name: "GV_ADD_ACPOS",
                    Value: e.getParameter("selectedItem").getTitle()
                },
                success: e => {
                    this.getOwnerComponent().getModel("mainModel").read("/f4resnameSet", {
                        success: (
                            {results: e}
                        ) => {
                            console.log(e);
                            this._f4Model.setProperty("/resname", e.map(e => ({
                                ... e,
                                key: e.resName,
                                value: e.resName
                            })))
                        },
                        error: function () {}
                    })
                }
            })
        },
        onActionBtn: function (e) {
            const s = t.getObjnr();
            let n = "",
                i = "";
            const a = this.byId("idTableForecast").getSelectedIndices();
            if (a.length !== 0) {
                a.forEach(e => {
                    const t = this.byId("idTableForecast").getBinding("rows").getContextByIndex(e).getObject();
                    if (n && t.Objnr) {
                        n += ",";
                        i += ","
                    }
                    if (t.Objnr) {
                        n += t.Objnr
                    }
                    if (t.Kstar) {
                        i += t.Kstar
                    }
                })
            }
            const l = t.initFcastChgParam();
            l.Objnr = s;
            l.Parameter1 = i;
            l.Action = e.getSource().data("Action");
            l.Parameter2 = n;
            const c = this.getOwnerComponent().getModel("mainModel");
            if (l.Action === "BUDGCOPY") {
                r.information(`${
                    t.resText("P35")
                }?`, {
                    title: t.resText("P35"),
                    actions: [
                        r.Action.YES, r.Action.NO
                    ],
                    emphasizedAction: r.Action.NO,
                    onClose: e => {
                        if (e === r.Action.YES) {
                            o.show("Loading");
                            c.callFunction("/actionForecast", {
                                method: "GET",
                                urlParameters: l,
                                success: e => {
                                    o.hide();
                                    this.fillTable();
                                    this.byId("idTableForecast").clearSelection();
                                    this._successOnSubmitChanges(this)
                                },
                                error: e => {
                                    o.hide()
                                }
                            })
                        }
                    },
                    dependentOn: this.getView()
                })
            } else {
                c.callFunction("/actionForecast", {
                    method: "GET",
                    urlParameters: l,
                    success: e => {
                        if (l.Action === "DETAIL_CTC") {
                            if (a.length !== 0) {
                                const e = t.getIconTabBar();
                                e ?. setSelectedKey("TAB_DET_CTC_PLAN");
                                e ?. fireSelect()
                            }
                        } else {
                            this.fillTable();
                            this.byId("idTableForecast").clearSelection();
                            this._successOnSubmitChanges(this)
                        } o.hide()
                    },
                    error: function (e) {
                        o.hide()
                    }
                })
            }
        },
        f4_data: function () {
            this.getOwnerComponent().getModel("mainModel").callFunction("/f4DetFcastLookup", {
                method: "GET",
                urlParameters: {
                    name: "LSTAR"
                },
                success: function (e) {
                    this._oModel.setProperty("/lstar", e.results)
                }.bind(this),
                error: function () {}
            });
            this.getOwnerComponent().getModel("mainModel").callFunction("/f4DetFcastLookup", {
                method: "GET",
                urlParameters: {
                    name: "KOSTL"
                },
                success: function (e) {
                    this._oModel.setProperty("/kostl", e.results)
                }.bind(this),
                error: function () {}
            })
        },
        onRollUpPressed: function (e) {
            let s;
            const o = t.getObjnr();
            if (e.getParameter("pressed")) {
                s = "X"
            } else {
                s = " "
            }
            const n = t.initFcastChgParam();
            n.Objnr = o;
            n.Key = o.padStart(22, " ").padEnd(39, " ");
            n.Action = "ROLLUP";
            n.ActionValue = s;
            n.ActionField = "GCL_SCREEN->ML_CONFIG-ROLLUP_ON";
            const i = this.getOwnerComponent().getModel("mainModel");
            i.callFunction("/actionForecast", {
                method: "GET",
                urlParameters: n,
                success: (e, t) => {
                    this.fillTable()
                },
                error: function (e) {}
            })
        },
        showHideFields: function () {
            const e = this.byId("idRollUp").getPressed();
            if (e) {
                if (!this._saved) {
                    this._saved = JSON.stringify(this._oTPCidTableForecast._getCurrentTablePersoData());
                    const e = JSON.parse(this._saved);
                    e.aColumns.map(function (e) {
                        if (e.id.includes("Posid") || e.id.includes("ActName") || e.id.includes("WbsDescr")) {
                            e.visible = false
                        }
                    });
                    this._oTPCidTableForecast.setAutoSave(false);
                    this._oTPCidTableForecast.getPersoService().changePersoData(e).done(function () {
                        this._oTPCidTableForecast.refresh()
                    }.bind(this))
                }
            } else if (this._saved && this._oTPCidTableForecast) {
                this._oTPCidTableForecast.getPersoService().changePersoData(JSON.parse(this._saved));
                this._oTPCidTableForecast.refresh();
                this._saved = null;
                this._oTPCidTableForecast.setAutoSave(true)
            }
        },
        _successOnSubmitChanges: function (e) {
            sap.ui.getCore().getEventBus().publish("main", "updateModel", this)
        },
        onPersoButtonPressed: function (e) {
            const t = e.getSource().getParent().data("persoId");
            if (this["_oTPC" + t]) {
                this["_oTPC" + t].openDialog(i.get_oTPC_dialog_params())
            }
        },
        onPersoRestore: function (e) {
            const t = e.getSource().getParent().data("persoId");
            const s = this["_oTPC" + t];
            const o = a.persoHandle.call(this, t);
            s.getPersoService().delPersData();
            s.getPersoService().selectProfile(this._oModel.oData[o.colPath].find(e => e.TableName === o.handle).Variant, o, this)
        },
        setTableColumns: function (e, s, o, n, i, a) {
            const l = {
                oData: e,
                oModel: this._oModel,
                tableId: s,
                metaTable: o,
                columnDataPath: n,
                oTable: i,
                bSave: a
            };
            t.setTableColumns(l, this.columnFactory.bind(this), this)
        },
        getValueActions: function (e) {
            const t = e.toString();
            const s = t.slice(0, 1);
            const o = t.slice(-1);
            const n = ["+", "-"].includes(s) ? s : null;
            const i = ["%", ","].includes(o) ? o : null;
            let a = t;
            if (n !== null) {
                a = a.slice(1)
            }
            if (i !== null) {
                a = a.slice(0, -1)
            }
            return {value: a, sign: n, action: i}
        },
        columnFactory: function (e, s, o, i) {
            const a = o.name;
            const l = o.type;
            const r = o["sap:label"];
            const c = o["sap:visible"] !== "false" && ! s;
            const d = o.maxLength ? parseInt(o.maxLength, 10) : 10;
            let u;
            switch (l) {
                case "Edm.String":
                    if (a === "Description") {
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
            const h = !!(a === "FcastComments" || a === "Slstar" || a === "Skostl");
            const g = function (e, s, o) {
                let n = {};
                let i,
                    a;
                switch (e) {
                    case "po": n = s.getSource().getParent().getBindingContext().getObject();
                        s.getSource().getModel("mainModel").callFunction("/getCommitments", {
                            urlParameters: {
                                Ebeln: n.Ebeln,
                                Ebelp: n.Ebelp
                            },
                            success: function (s) {
                                const o = s.getCommitments;
                                if (o) {
                                    i = [
                                        o.refbt,
                                        o.refbn,
                                        o.gjahr,
                                        o.rfpos,
                                        "forecast"
                                    ].toString();
                                    a = t.getHostUrl() + i + ";L_CTRL-LOW=" + e;
                                    window.open(a, "_blank")
                                }
                            }
                        });
                        break;
                    case "forecast":
                        const l = s.getSource().getParent().getBindingContext().getObject();
                        const r = [l.Objnr, l.Kstar, o, "forecast"].toString();
                        s.getSource().getModel("mainModel").callFunction("/backendfunction", {
                            method: "GET",
                            urlParameters: {
                                Action: "DRILDOWN",
                                Name: "DRILDOWN",
                                Value: r
                            },
                            success: function (s, o) {
                                if (s.results[0].Value) {
                                    a = t.getHostUrl() + r + ";L_CTRL-LOW=" + e;
                                    window.open(a, "_blank")
                                }
                            },
                            error: function (e) {}
                        });
                        break
                }
            };
            const p = e => {
                const s = e.getId() === "change" ? "value" : "selected";
                const o = e.getSource().getBindingInfo(s).binding.getContext().getPath();
                const n = this.byId("idTableForecast").getModel().getProperty(o);
                const i = e.getSource().getBindingInfo(s).binding.getPath();
                const a = e.getParameter(s);
                let l;
                if (s === "value") {
                    if (! h) {
                        const s = this.getValueActions(this._liveValue);
                        const o = t.valueToNumber(s.value);
                        if (o === null) {
                            e.getSource().setValue(0);
                            return
                        }
                        const n = Math.abs(s.action === "%" ? Number(o) * 100 : Number(o));
                        l = `${
                            s.sign || ""
                        }${
                            n.toString()
                        }${
                            s.action ? "," : ""
                        }`
                    } else {
                        l = a || e.getParameter("newValue")
                    }
                } else {
                    l = a
                }
                const r = t.initFcastChgParam();
                r.Objnr = n.Objnr;
                r.Kstar = n.Kstar;
                r.Action = "CHANGE";
                r.ActionValue = l;
                r.ActionField = i;
                r.Key = n.Objnr.padStart(22, " ") + n.Kstar.padStart(10, " ") + n.Acpos.padStart(14, " ") + n.ResName.padStart(15, " ");
                t.setFcastChgParam(r);
                const c = this.getOwnerComponent().getModel("mainModel");
                c.callFunction("/actionForecast", {
                    method: "GET",
                    urlParameters: r,
                    success: function (e, t) {
                        this.fillTable();
                        this._successOnSubmitChanges(this)
                    }.bind(this),
                    error: function (e) {}
                })
            };
            const m = [
                "EstCtc",
                "EstRate",
                "EstEac",
                "EstQac",
                "EstRate",
                "EstQtc",
                "FcastComments",
                "Accrual",
                "Skostl",
                "Slstar"
            ];
            const f = [
                "CostActualMe",
                "CostActualTd",
                "CostActual",
                "CommitmentsMe",
                "CommitmentsTd",
                "Commitments"
            ];
            const b = {
                Slstar: "/lstar",
                Skostl: "/kostl"
            };
            const C = m.includes(a);
            const T = i.includes("idTableForecast");
            const P = f.includes(a);
            const _ = ["Slstar", "Skostl"].includes(a);
            const S = _ ? {
                path: b[a],
                templateShareable: true,
                template: new sap.ui.core.ListItem(
                    {text: "{text}", key: "{text}", additionalText: "{additionalText}"}
                )
            } : null;
            const y = e => {
                this._liveValue = e.getParameter("value")
            };
            const w = new n({
                value: {
                    path: a,
                    type: h ? new sap.ui.model.type.String : t.floatType(2)
                },
                width: "100%",
                textAlign: sap.ui.core.TextAlign.Left,
                showValueHelp: true,
                showValueHelpIcon: true,
                valueHelpRequest: function (e) {
                    this.onCommentDialog(e)
                }.bind(this),
                editable: false
            }).addStyleClass("txtOnly").addStyleClass("dblClick");
            const O = new n({
                value: {
                    path: a,
                    type: h ? new sap.ui.model.type.String : t.floatType(2)
                },
                inputColorMode: {
                    normal: "#f7f7f7",
                    edit: "#ffffff",
                    fixed: "aliceblue"
                },
                width: "100%",
                textAlign: h ? sap.ui.core.TextAlign.Left : sap.ui.core.TextAlign.Right,
                showValueHelp: a === "FcastComments",
                showValueHelpIcon: a === "FcastComments",
                valueHelpRequest: e => {
                    this.onCommentDialog(e)
                },
                editable: {
                    parts: [
                        {
                            path: "header>/ctrl/edit"
                        },
                        {
                            path: "Katyp"
                        },
                        {
                            path: "PlanAllowed"
                        },
                        {
                            path: "RcAllocExists"
                        }, {
                            path: "StatusBansFcast"
                        }
                    ],
                    formatter: (e, t, s, o, n) => {
                        if (n) {
                            return false
                        }
                        switch (a) {
                            case "Slstar":
                            case "Skostl":
                                if (t === "43" && e && s) {
                                    return true
                                }
                                break;
                            default:
                                if (e && t !== "41" && s && ! o) {
                                    return true
                                }
                        }
                        return false
                    }
                },
                showSuggestion: !! _,
                suggestionItems: _ ? S : [],
                visible: {
                    path: "_sumRow",
                    formatter: function (e) {
                        return ! e
                    }
                },
                liveChange: y,
                change: p
            }).addStyleClass(h ? "txtOnly" : "").addStyleClass(a === "FcastComments" ? "dblClick" : "noDblClick");
            const M = new sap.m.Link({
                text: {
                    path: a,
                    type: new sap.ui.model.type.String
                },
                emphasized: true,
                press: function (e) {
                    const s = e.getSource().getText();
                    t.navigateTreeByPosid(s)
                }
            }).addStyleClass("hyperLinkColor novLnkMargin");
            const E = new sap.m.Link({
                text: {
                    path: a,
                    type: a === "Posid" ? new sap.ui.model.type.String : t.floatType(2)
                },
                enabled: {
                    path: "Posid",
                    formatter: function (e) {
                        return ! e
                    }
                },
                emphasized: a === "Posid",
                press: function (e) {
                    g("forecast", e, a)
                }
            }).addStyleClass("hyperLinkColor novLnkMargin");
            const F = new sap.m.Link({
                text: {
                    path: a
                },
                emphasized: false,
                press: function (e) {
                    g("po", e, a)
                }
            }).addStyleClass("hyperLinkColor novLnkMargin");
            const I = new sap.ui.core.Icon({src: "{ExpectionIcon}", color: "{=${ExceptionIndicator} === 'Success' ? 'Positive' : ( ${ExceptionIndicator} === 'Error' ? 'Negative' : ( ${ExceptionIndicator} === 'Error' ? 'Negative' : ( ${ExceptionIndicator} === 'Warning' ? 'Critical' : 'Default' )))}", width: "15px", visible: true});
            const v = new sap.ui.core.Icon({src: "{=${IconDetails}?'sap-icon://detail-view':null}", width: "15px", visible: true}).attachPress(e => {
                const s = e.getSource().getParent().getBindingContext().getObject();
                sap.ui.getCore().getEventBus().publish("Forecast", "PurchaseOrderSelect", s);
                const o = this.getOwnerComponent().getModel("mainModel");
                o.callFunction("/actionPO", {
                    method: "GET",
                    urlParameters: {
                        Action: "SET_HDR",
                        Value: JSON.stringify(
                            {Lifnr: s.Lifnr, Ebeln: s.Ebeln, Ebelp: s.Ebelp}
                        )
                    },
                    success: () => {
                        const e = t.getIconTabBar();
                        e ?. setSelectedKey("TAB_PO_DETAILS");
                        e ?. fireSelect()
                    }
                })
            });
            const A = new sap.m.Text({
                text: {
                    path: a,
                    type: l.indexOf("Decimal") >= 0 ? t.floatType(2) : new sap.ui.model.type.String
                },
                wrapping: false
            }).addStyleClass(a === "FcastComments" ? "dblClick" : "noDblClick").addStyleClass("novTxtLeftMargin");
            const x = new sap.m.CheckBox({
                selected: {
                    path: a
                },
                visible: {
                    path: "Posid",
                    formatter: function (e) {
                        return ! e
                    }
                },
                select: p,
                editable: {
                    path: "header>/ctrl/edit"
                }
            }).addStyleClass("sapUiSizeCompact chkBoxCenter");
            let B;
            if (a === "ExceptionIndicator" || a === "CtcNegative" || a === "Zeroed" || a === "IconDetails") {
                B = "Center"
            } else if (l ?. includes("Decimal")) {
                B = "End"
            } else {
                B = "Begin"
            }
            let V;
            if (C && T) {
                V = O
            } else if (T && (a === "CtcNegative" || a === "Zeroed")) {
                V = x
            } else if (a === "Posid" || a === "ActName") {
                V = M
            } else if (P && T) {
                V = E
            } else if ((a === "Ebeln" || a === "Ebelp") && ! T) {
                V = F
            } else if (a === "ExceptionIndicator") {
                V = I
            } else if (a === "IconDetails") {
                V = v
            } else if (a === "FcastComments") {
                V = w
            } else {
                V = A
            }
            return new sap.ui.table.Column(i, {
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
                    {text: r}
                ),
                template: V,
                hAlign: B
            })
        }
    })
});
// # sourceMappingURL=Forecast.controller.js.map
