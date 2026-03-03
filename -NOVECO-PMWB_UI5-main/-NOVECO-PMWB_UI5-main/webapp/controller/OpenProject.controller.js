sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "com/noveco/pmwb/utils/Util",
    "sap/ui/core/Fragment",
    "sap/ui/core/library",
    "com/noveco/pmwb/utils/constParam"
], function (e, t, n, o, s, r) {
    "use strict";
    let i;
    let a;
    let l;
    return e.extend("com.noveco.pmwb.controller.OpenProject", {
        onInit: function (e) {
            sap.ui.getCore().byId("idOpenFragment--openProjectDialog").addEventDelegate({
                onsapenter: () => {
                    if (sap.ui.getCore().byId("idOpenFragment--inputProject").getValue().length > 0 && sap.ui.getCore().byId("idOpenFragment--inputPlanningDate").getValue().length > 0 && !this._inputSubmit) {
                        this.handleBtnPressOpenProject()
                    } else {
                        this._inputSubmit = false
                    }
                }
            }, this);
            sap.ui.getCore().byId("idOpenFragment--inputProject").attachSubmit(() => {
                this._inputSubmit = true;
                const e = sap.ui.getCore().byId("idOpenFragment--inputProject").getValue().toUpperCase();
                sap.ui.getCore().byId("idOpenFragment--inputProject").setValue(e);
                this.getWbsScope(e);
                this.handleBtnPressOpenProject()
            });
            sap.ui.getCore().byId("idOpenFragment--inputPlanningDate").addEventDelegate({
                onsapenter: () => {
                    const e = sap.ui.getCore().byId("idOpenFragment--inputPlanningDate");
                    if (e.getValue().length === 0) {
                        this._inputSubmit = true;
                        e.setValue(n.dateToAbap(this._selected_row.PlanPeriod))
                    } else if (e.getValueState === "Error") {
                        this._inputSubmit = true
                    }
                }
            }, this);
            sap.ui.getCore().byId("idOpenFragment--inputProject").attachSuggestionItemSelected(e => {
                sap.ui.getCore().byId("idOpenFragment--inputProject").setValue(e.getParameter("selectedRow").getBindingContext().getObject().text);
                this.handleBtnPressOpenProject()
            });
            i = e;
            a = e.oOpenPrjCtrl
        },
        getById: function (e) {
            return sap.ui.getCore().byId("idOpenFragment--" + e)
        },
        handleBtnPressOpenProject: function () {
            if (sap.ui.getCore().byId("idOpenFragment--inputPlanningDate").getValueState() === "Error") {
                n.showMsg("Invalid Date", "Error");
                return
            }
            const e = a.getById("idProjectListTable");
            const t = [];
            if (e.getSelectedIndices().length > 0) {
                const o = e.getSelectedIndices();
                o.forEach(function (n) {
                    t.push({pspid: e.getContextByIndex(n).getObject("ProjPosid")})
                });
                const s = a.getById("inputPlanningDate").getValue().length === 0;
                a.setOpenFields(e.getContextByIndex(o[0]).getObject());
                if (l !== o.toString() || s) {
                    const e = n.resText("T15");
                    n.showMsg(e, "Information");
                    l = o.toString();
                    return
                }
                l = null
            } else {
                if (a.getById("inputProject").getValue() === "" || ! a.getById("inputProject").getValue()) {
                    const e = i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("plsEnterProject");
                    n.showMsg(e);
                    return
                }
            }
            const o = a.getById("inputProject").getValue();
            if (! o || o.length === 0) {
                return
            }
            const r = a.getById("inputWBS").getValue() || "";
            const c = {
                PspidRange: t.length > 0 ? JSON.stringify(t) : "",
                PosidRange: "",
                Pspid: o,
                PspidTo: "",
                Posid: r,
                PosidTo: i.f4Model().getProperty("/toRange") ? i.f4Model().getProperty("/toRange") : "",
                PlanPeriod: a.getById("inputPlanningDate").getValue() ? a.getById("inputPlanningDate").getValue() : "",
                Vernr: a.getById("inputPersResp").getValue() ? a.getById("inputPersResp").getValue() : ""
            };
            const p = i.getOwnerComponent().getModel("mainModel");
            p.callFunction("/openDialog", {
                method: "GET",
                urlParameters: c,
                success: e => {
                    const t = e.messageText;
                    const o = e.Value;
                    const r = e.messageType;
                    const l = e.Name;
                    const d = s.ValueState;
                    if (r === "dlg") {
                        const e = new sap.m.Button({
                            text: "Cancel",
                            press: function () {
                                r.close()
                            }
                        });
                        let n = [e];
                        let s = "";
                        if (sap.ui.getCore().byId("idPlnPeriodDialog")) {
                            let e = sap.ui.getCore().byId("idPlnPeriodDialog");
                            e.destroy();
                            e = null
                        }
                        switch (l) {
                            case "rollback": s = i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("P15");
                                const t = new sap.m.Button({
                                        text: i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("P26"),
                                        press: () => {
                                            Promise.all([
                                                a.setVariablesAsync("GV_ROLL_BACK_DATE", c.PlanPeriod),
                                                a.setVariablesAsync("GV_ROLL_BACK", "X", function () {
                                                    a.openProject(c.Pspid)
                                                })
                                            ]).then(function (e) {
                                                e.forEach(function (e) {
                                                    if (e) {
                                                        e()
                                                    }
                                                })
                                            });
                                            r.close()
                                        }
                                    }),
                                    o = new sap.m.Button({
                                        text: i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("P20"),
                                        press: function () {
                                            p.callFunction("/backendfunction", {
                                                method: "GET",
                                                urlParameters: {
                                                    Action: "SET_GLOBAL_VAR",
                                                    Name: "GV_HISTORY_DISPLAY",
                                                    Value: "X"
                                                },
                                                success: () => {
                                                    a.openProject(c.Pspid)
                                                }
                                            });
                                            r.close()
                                        }
                                    });
                                n = [t, o, e];
                                break;
                            case "early_period": s = i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("P24");
                                const l = new sap.m.Button({
                                    text: "Back",
                                    press: function () {
                                        r.close()
                                    }
                                });
                                n = [l, e];
                                break;
                            default:
                                return
                        }
                        let r = new sap.m.Dialog("idPlnPeriodDialog", {
                            title: s,
                            type: "Message",
                            resizable: false,
                            state: d.Information,
                            content: new sap.m.Text(
                                {
                                    text: t.length === 0 ? o : t + "\n" + o
                                }
                            ),
                            buttons: n,
                            afterClose: function () {
                                console.log("after close");
                                r.destroy();
                                r = null
                            }
                        });
                        r.open();
                        if (i._oPopover) {
                            i._oPopover.close();
                            i._oPopover.destroy();
                            i._oPopover = null
                        }
                        return
                    } else if (r === "err") {
                        return
                    }
                    if (! c.PlanPeriod || l === "plan_period") {
                        const e = i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("chkPlaningPeriod");
                        console.info("showMessageCheckPeriod");
                        n.showMsg(e);
                        a.getById("inputPlanningDate").setValue(o)
                    } else {
                        a.openProject(c.Pspid)
                    }
                },
                error: function (e) {}
            })
        },
        openProject: function (e) {
            n.setProjectId(e);
            n.saveTreeIndex(-1);
            i.loadProjectData(e);
            n.hideMessage()
        },
        setVariablesAsync: function (e, t, n) {
            const o = i.getOwnerComponent().getModel("mainModel");
            return new Promise(function (s, r) {
                o.callFunction("/backendfunction", {
                    method: "GET",
                    urlParameters: {
                        Action: "SET_GLOBAL_VAR",
                        Name: e,
                        Value: t
                    },
                    success: e => {
                        s(n)
                    }
                })
            })
        },
        handleBtnPressMultiSelect: function (e) {
            const o = i.getOwnerComponent().getModel("mainModel");
            o.read("/ProjSelTreeSet", {
                success: function (e) {
                    const s = n.buildTree(e.results, "Id", "Parent", "000000");
                    this._treeModel.setProperty("/selProjRows", s);
                    function r(e) {
                        const t = {
                            PspidRange: JSON.stringify(e),
                            PosidRange: "",
                            Pspid: "",
                            PspidTo: "",
                            Posid: "",
                            PosidTo: "",
                            PlanPeriod: "",
                            Vernr: ""
                        };
                        o.callFunction("/openDialog", {
                            method: "GET",
                            urlParameters: t,
                            success: function (
                                {messageType: e, Value: t}
                            ) {
                                if (e === "err") {
                                    return
                                }
                                n.setProjectId(t);
                                a.openProject(t)
                            }
                        })
                    }
                    const l = new sap.m.Dialog({
                        id: "idProjSelectDialog",
                        title: i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("labelSelectProject"),
                        type: "Standard",
                        resizable: false,
                        stretch: true,
                        content: new sap.ui.xmlfragment(i.getView().getId(), "com.noveco.pmwb.view.f.projSelect", i),
                        buttons: [
                            new sap.m.Button(
                                {
                                    text: "Change Selection",
                                    icon: "sap-icon://kpi-managing-my-area",
                                    press: function () {
                                        this.onTest()
                                    }.bind(i)
                                }
                            ).addStyleClass("sapUiSizeCompact"),
                            new sap.m.Button(
                                {
                                    text: "Adopt All",
                                    type: sap.m.ButtonType.Accept,
                                    icon: "sap-icon://multiselect-all",
                                    press: function () {
                                        const e = i._treeModel.oData.selProjRows.nodes.reduce(function (e, t, o) {
                                            e.push({
                                                pspid: i._treeModel.oData.selProjRows.nodes[o].Identification,
                                                posid: n.getChildren(i._treeModel.oData.selProjRows, "/selProjRows/nodes/" + o + "/nodes").reduce(function (e, t) {
                                                    if (t.Type === "PR") {
                                                        e.push(t.Identification)
                                                    }
                                                    return e
                                                }, [])
                                            });
                                            return e
                                        }, []);
                                        if (e.length === 0) {
                                            return
                                        }
                                        r.bind(i)(e);
                                        l.close()
                                    }
                                }
                            ).addStyleClass("sapUiSizeCompact"),
                            new sap.m.Button(
                                {
                                    text: "Adopt Selected",
                                    type: sap.m.ButtonType.Accept,
                                    icon: "sap-icon://multi-select",
                                    press: function () {
                                        const e = i.byId("idSelProjTree").getSelectedIndices().reduce(function (e, t) {
                                            const n = i.byId("idSelProjTree").getContextByIndex(t).getObject();
                                            const o = i.byId("idSelProjTree").getContextByIndex(t).getPath().split("/").slice(0, 4).join("/");
                                            if (n.Type === "PD") {
                                                e.push({pspid: n.Identification, posid: []})
                                            } else {
                                                const t = i._treeModel.getProperty(o).Identification;
                                                const s = e.find(e => e.pspid && e.pspid === t);
                                                if (s) {
                                                    s.posid = s.posid ? s.posid.concat(n.Identification) : [n.Identification]
                                                } else {
                                                    e.push({
                                                        pspid: t,
                                                        posid: [n.Identification]
                                                    })
                                                }
                                            }
                                            return e
                                        }, []);
                                        if (e.length === 0) {
                                            return
                                        }
                                        r.bind(i)(e);
                                        l.close()
                                    }
                                }
                            ).addStyleClass("sapUiSizeCompact"),
                            new sap.m.Button(
                                {
                                    text: "Cancel",
                                    type: sap.m.ButtonType.Reject,
                                    icon: "sap-icon://sys-cancel",
                                    press: function () {
                                        l.close()
                                    }
                                }
                            ).addStyleClass("sapUiSizeCompact")
                        ],
                        afterClose: function () {
                            l.destroy()
                        }
                    });
                    l.open();
                    l.setModel(i.treeModel());
                    const c = i.getView().getId() + "--idSelProjTree";
                    const p = i.byId(c);
                    p.bindRows({
                        path: "/selProjRows",
                        parameters: {
                            arrayNames: ["nodes"]
                        }
                    });
                    const d = [];
                    d.push(new t("TableName", sap.ui.model.FilterOperator.EQ, "ALV1"));
                    o.read("/ColumnSet", {
                        filters: d,
                        success: function (e) {
                            this.treeModel().setProperty("/projSelectColumns", e);
                            this.setTableColumns(e.results, c, "NOVECO.UI5_PMWB_SRV.ProjSelTree", "selProjColumns", p, false)
                        }.bind(this),
                        error: function () {}
                    })
                }.bind(i)
            })
        },
        handleBtnPressSelectCancel: function () {
            i._oPopover.close();
            i._oPopover.destroy();
            i._oPopover = null;
            n.hideMessage()
        },
        handleSuggest: function (e) {
            const t = e.getSource().data().f4help;
            const n = e.getParameter("suggestValue");
            const o = [];
            let s;
            switch (t) {
                case "projHelp": a.setInputs(false);
                    const e = JSON.stringify({
                        Pspid: n.toUpperCase() + "*",
                        Post1: n.toUpperCase() + "*"
                    });
                    this.mainModel().callFunction("/actionF4Lookup", {
                        method: "GET",
                        urlParameters: {
                            action: "projHelp",
                            JSONParameters: e
                        },
                        success: e => {
                            const t = JSON.parse(e.actionF4Lookup.jsonString1);
                            const n = t.map(e => ({
                                text: e.pspid,
                                key: e.pspidint,
                                Post1: e.post1,
                                Verna: e.verna,
                                Vernr: e.vernr,
                                Pspnr: e.pspnr
                            }));
                            this._f4Model.setProperty("/helpRows", n)
                        }
                    });
                    break;
                case "wbsHelp": s = i._f4Model.oData.wbs_list || [];
                    for (const e of s) {
                        if (e.Post1.toUpperCase().match(new RegExp("^" + n.toUpperCase())) || e.Posid.toUpperCase().match(new RegExp("^" + n.toUpperCase()))) {
                            o.push({text: e.Posid, key: e.PosIdInt, Post1: e.Post1, Pspid: e.Pspid})
                        }
                        if (o.length >= 100) {
                            break
                        }
                    }
                    this._f4Model.setProperty("/helpRows", o);
                    break;
                case "perHelp": s = i._f4Model.oData.person_list || [];
                    for (const e of s) {
                        if (e.vernr ?. toUpperCase().match(new RegExp("^" + n.toUpperCase())) || e.verna ?. toUpperCase().match(new RegExp("^" + n.toUpperCase()))) {
                            o.push({Vernr: e.vernr, key: e.vernr, Verna: e.verna})
                        }
                        if (o.length >= 100) {
                            break
                        }
                    }
                    const t = new Map;
                    o.forEach(e => {
                        if (! t.has(e.key)) {
                            t.set(e.key, e)
                        }
                    });
                    this._f4Model.setProperty("/helpRows", Array.from(t.values()));
                    break
            }
            e.getSource().setFilterSuggests(false)
        },
        handleInputSuggestionItemSelectedProject: function (e) {
            if (e.getParameter("selectedRow")) {
                a.getWbsScope(e.getParameter("selectedRow").getBindingContext().getObject().text)
            } else {
                a.setInputs(false)
            }
        },
        getWbsScope: function (e) {
            const n = i.getOwnerComponent().getModel("mainModel");
            if (i._blockWBSRequest) {
                return
            }
            i._blockWBSRequest = true;
            const o = [];
            if (e) {
                o.push(new t("Pspid", sap.ui.model.FilterOperator.EQ, e))
            }
            n.read("/WBSListSearchSet", {
                filters: o,
                success: function (
                    {results: e}
                ) {
                    i._blockWBSRequest = false;
                    i.f4Model().setProperty("/wbs_list", e);
                    const t = e.filter(e => e.Vernr !== "00000000" && e.Vernr.length > 0).map(e => ({vernr: e.Vernr, verna: e.Verna}));
                    i.f4Model().setProperty("/person_list", t);
                    a.setInputs(true)
                },
                error: function () {}
            })
        },
        selectScreen: function (e, t, n) {
            sap.ui.getCore().getEventBus().unsubscribe("selectScreen", "data", this.oOpenPrjCtrl.selectScreen, this);
            o.byId("selectScreen", "appContainer").getComponentInstance().oContainer.getParent().close();
            this.oOpenPrjCtrl.setInputFromSelectScreen("inputProject", n.Pspid)
        },
        handleInputValueHelpRequestProj: function (e) {
            sap.ui.getCore().createComponent({
                name: "com.noveco.ProjectSelectScreen",
                url: "/sap/bc/ui5_ui5/noveco/projectselsrc",
                async: true,
                componentData: {
                    startupParameters: {
                        loadForm: "projectHelp"
                    }
                },
                manifest: true
            }).then(function (e) {
                if (!this._selectionScreenDialog) {
                    this._selectionScreenDialog = new sap.m.Dialog("idSSDialog", {
                        contentHeight: "485px",
                        contentWidth: "900px",
                        title: this.get18nText("labelSelectProject"),
                        type: "Standard",
                        resizable: false,
                        draggable: true,
                        stretch: false,
                        content: new sap.ui.xmlfragment("selectScreen", "com.noveco.pmwb.view.f.selectionScreen", this),
                        endButton: new sap.m.Button(
                            {
                                text: this.get18nText("labelCancel"),
                                type: "Reject",
                                press: function () {
                                    this._selectionScreenDialog.close()
                                }.bind(this)
                            }
                        ),
                        afterClose: function () {
                            this._selectionScreenDialog.destroy();
                            this._selectionScreenDialog = null
                        }.bind(this)
                    })
                }
                sap.ui.getCore().getEventBus().subscribe("selectScreen", "data", this.oOpenPrjCtrl.selectScreen, this);
                this._selectionScreenDialog.open();
                o.byId("selectScreen", "appContainer").setComponent(e)
            }.bind(this)).catch(function (e) {
                jQuery.sap.log.error(e)
            })
        },
        handleTglRecent: function (e) {
            let n;
            if (e.getParameter("id").indexOf("idFavorite") < 0) {
                a.getById("idRecent").setPressed(true);
                a.getById("idFavorite").setPressed(false);
                n = "2"
            } else {
                a.getById("idRecent").setPressed(false);
                a.getById("idFavorite").setPressed(true);
                n = "1"
            }
            const o = [];
            o.push(new t("Type", sap.ui.model.FilterOperator.EQ, n));
            a.getById("idProjectListTable").getBinding("rows").filter(o)
        },
        handleBtnPressDel: function () {
            a.userCommandFavorites("PROJ_DEL_FAV")
        },
        handleBtnPressAddFav: function () {
            a.userCommandFavorites("PROJ_ADD_FAV")
        },
        setInputs: function (e) {
            if (! e) {
                a.getById("inputWBS").setValue(null);
                a.getById("inputPersResp").setValue(null);
                a.getById("inputPlanningDate").setValue(null)
            }
            a.getById("inputWBS").setEnabled(e);
            a.getById("inputPersResp").setEnabled(e && !! i._f4Model.oData.person_list ?. length);
            a.getById("inputPlanningDate").setEnabled(e)
        },
        setInputFromSelectScreen: function (e, t) {
            if (e === "inputProject") {
                a.getById("inputProject").setValue(t);
                a.getById("inputPlanningDate").setValue(null);
                a.getWbsScope(t);
                a.handleBtnPressOpenProject()
            }
        },
        userCommandFavorites: function (e) {
            const t = a.getById("idProjectListTable");
            const n = t.getSelectedIndices();
            const o = [];
            n.forEach(function (e) {
                o.push(t.getContextByIndex(e).getObject().Id)
            });
            i.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "USER_COMMANDS",
                    Name: e,
                    Value: o
                },
                success: function () {
                    const e = i.getOwnerComponent().getModel("mainModel");
                    e.read("/ProjectSet", {
                        success: function (e) {
                            i.f4Model().setProperty("/project_pick", e.results)
                        }
                    })
                }
            });
            t.clearSelection()
        },
        handleLinkPress: function (e) {
            a.getById("idProjectListTable").clearSelection();
            const t = e.getSource().getBindingContext().getObject();
            a._selected_row = t;
            a.setOpenFields(t);
            sap.ui.getCore().byId("idOpenFragment--inputPlanningDate").setValueState("None");
            const o = i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("chkPlaningPeriod");
            n.showMsg(o, "Information");
            a.getWbsScope(t.ProjPosid)
        },
        getHistoryListIcon: function (e) {
            return r.treeIcon(e)
        },
        setOpenFields: function (e) {
            a.getById("inputProject").setValue(e.ProjPosid);
            a.getById("inputWBS").setValue(e.WbsPosid);
            a.getById("inputPlanningDate").setValue(n.formatDate(e.PlanPeriod));
            a.getById("inputPersResp").setValue(e.Verna);
            a.setInputs(true)
        },
        periodCheckMessage: function (e) {
            if (a.getById("inputPlanningDate").getValue().length === 0) {
                a.getById("inputProject").setValue(e.ProjPosid);
                a.getById("inputWBS").setValue(e.WbsPosid);
                a.getById("inputPlanningDate").setValue(n.formatDate(e.PlanPeriod));
                a.getById("inputPersResp").setValue(e.Verna);
                const t = i.getOwnerComponent().getModel("i18n").getResourceBundle().getText("chkPlaningPeriod");
                n.showMsg(t, "Information");
                return true
            }
            return false
        }
    })
});
// # sourceMappingURL=OpenProject.controller.js.map
