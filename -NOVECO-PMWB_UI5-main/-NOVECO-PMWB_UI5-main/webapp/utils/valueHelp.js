sap.ui.define([
    "sap/ui/core/Fragment",
    "sap/m/SearchField",
    "sap/m/ColumnListItem",
    "sap/m/Label",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (e, t, l, a, i, s) {
    "use strict";
    return {
        initHelpDialog: function (e, t) {
            this._oConfigModel = new sap.ui.model.json.JSONModel;
            this._oDataModel = e.getOwnerComponent().getModel("mainModel")
        },
        _configF4Dialog: function (e) {
            this._oConfigModel.setData(this.setCol(e.data("fldName")));
            const i = this._oConfigModel.getData().cols;
            this._oBasicSearchField = new t({showSearchButton: false});
            this._oValueHelpDialog.setKey(this._oConfigModel.getData().key);
            this._oValueHelpDialog.getFilterBar().setBasicSearch(this._oBasicSearchField);
            this._oValueHelpDialog.getFilterBar().destroyFilterGroupItems();
            this._oConfigModel.getData().searchFields.forEach(function (e) {
                const t = this._oConfigModel.getData().cols.find(t => t.template === e);
                if (t) {
                    this._oValueHelpDialog.getFilterBar().addFilterGroupItem(new sap.ui.comp.filterbar.FilterGroupItem({
                        groupName: "__$INTERNAL$",
                        name: t.template,
                        label: t.label,
                        control: [new sap.m.Input(
                                {name: t.template, value: t.value}
                            )]
                    }))
                }
            }.bind(this));
            this._oValueHelpDialog.getTableAsync().then(function (e) {
                e.setModel(this._oDataModel);
                e.setModel(this._oConfigModel, "columns");
                if (e.bindRows) {
                    i.forEach(function (t, l) {
                        if (t.hide) {
                            e.getColumns()[l].setVisible(false)
                        }
                    });
                    e.bindAggregation("rows", this._oConfigModel.getData().entitySet)
                }
                if (e.bindItems) {
                    e.bindAggregation("items", this._oConfigModel.getData().entitySet, function () {
                        return new l({
                            cells: i.map(function (e) {
                                return new a({text: `{${
                                        e.template
                                    }}`})
                            })
                        })
                    })
                }
                this._oValueHelpDialog.update()
            }.bind(this))
        },
        closeDialog: function () {
            this._oValueHelpDialog.close()
        },
        onFilterBarSearch: function (e) {
            const t = this._oBasicSearchField.getValue(),
                l = e.getParameter("selectionSet");
            const a = l.filter(e => e.getValue()).map(e => new i({path: e.getName(), operator: s.StartsWith, value1: e.getValue()}));
            const o = this._oConfigModel.getData().filters.map(e => new i({path: e, operator: s.StartsWith, value1: t}));
            a.push(new i({filters: o, and: false}));
            this._filterTable(new i({filters: a, and: true}))
        },
        _filterTable: function (e) {
            const t = this._oValueHelpDialog;
            t.getTableAsync().then(function (l) {
                if (l.bindRows) {
                    l.getBinding("rows").filter(e)
                }
                if (l.bindItems) {
                    l.getBinding("items").filter(e)
                }
                t.update()
            })
        },
        onValueHelpOkPress: function (e) {
            const t = e.getParameter("tokens");
            this._callCell.setValue(t[0].getKey());
            this._callCell.fireChange();
            this._oValueHelpDialog.close()
        },
        openValueHelp: function (t) {
            this._callCell = t.getSource();
            if (this._oValueHelpDialog) {
                this._oValueHelpDialog.destroy();
                this._oValueHelpDialog = null
            }
            const l = t.getSource();
            e.load({name: "com.noveco.pmwb.view.f.valueHelp", controller: this}).then(e => {
                this._oValueHelpDialog = e;
                this._configF4Dialog(l);
                this._oValueHelpDialog.open()
            })
        },
        setCol: function (e) {
            let t;
            switch (e) {
                case "Pernr":
                case "pernr": t = {
                        cols: [
                            {
                                label: "Pers.Num.",
                                template: "Pernr",
                                width: "7rem"
                            }, {
                                label: "First Name",
                                template: "Vorna",
                                width: "15rem"
                            }, {
                                label: "Last Name",
                                template: "Nachn"
                            }
                        ],
                        entitySet: "/f4pernrSet",
                        filters: [
                            "Vorna", "Nachn"
                        ],
                        searchFields: [
                            "Vorna", "Nachn"
                        ],
                        key: "Pernr"
                    };
                    break;
                case "Kostl":
                case "kostl": t = {
                        cols: [
                            {
                                label: "Cost center",
                                template: "Kostl",
                                width: "7rem"
                            },
                            {
                                label: "Cost Ctr. Short Text",
                                template: "Mctxt"
                            },
                            {
                                label: "CO Area",
                                template: "Kokrs",
                                value: "M320",
                                width: "7rem"
                            },
                            {
                                label: "Company Code",
                                template: "Bukrs",
                                hide: true,
                                value: "M320"
                            }, {
                                label: "Person Resp.",
                                template: "Verak"
                            }, {
                                label: "User Responsible",
                                template: "VerakUser"
                            }
                        ],
                        entitySet: "/f4kostlSet",
                        filters: ["Mctxt"],
                        searchFields: [
                            "Verak",
                            "Kokrs",
                            "Bukrs",
                            "VerakUser",
                            "Mctxt"
                        ],
                        key: "Kostl"
                    };
                    break;
                case "Lstar":
                case "lstar": t = {
                        cols: [
                            {
                                label: "Activity Type",
                                template: "Lstar",
                                width: "15rem"
                            }, {
                                label: "CO Area",
                                template: "Kokrs",
                                width: "15rem",
                                value: "M320"
                            }, {
                                label: "Language",
                                template: "Spras"
                            }, {
                                label: "Act. Type Short Text",
                                template: "Mctxt"
                            }
                        ],
                        entitySet: "/f4lstarSet",
                        filters: ["Mctxt"],
                        searchFields: [
                            "Kokrs", "Spras", "Mctxt"
                        ],
                        key: "Lstar"
                    };
                    break;
                case "Meeht":
                case "meeht": t = {
                        cols: [
                            {
                                label: "Commercial",
                                template: "Mseh3",
                                width: "15rem",
                                hide: true
                            }, {
                                label: "Internal UoM",
                                template: "Msehi",
                                width: "15rem"
                            }, {
                                label: "UoM Text",
                                template: "Msehl"
                            }, {
                                label: "Dimension text",
                                template: "Txdim"
                            }
                        ],
                        entitySet: "/f4meehtSet",
                        filters: ["Txdim"],
                        searchFields: [],
                        key: "Msehi"
                    };
                    break;
                case "Ekorg":
                case "ekorg": t = {
                        cols: [
                            {
                                label: "Purchasing Org.",
                                template: "Ekorg",
                                width: "7rem"
                            }, {
                                label: "Description",
                                template: "Ekotx"
                            }
                        ],
                        entitySet: "/f4ekorgSet",
                        filters: ["Ekotx"],
                        searchFields: [],
                        key: "Ekorg"
                    };
                    break;
                case "Ekgrp":
                case "ekgrp": t = {
                        cols: [
                            {
                                label: "Purch. Group",
                                template: "Ekgrp",
                                width: "7rem"
                            }, {
                                label: "Description",
                                template: "Eknam"
                            }, {
                                label: "Tel.no.purch.gp",
                                template: "Ektel"
                            }, {
                                label: "Fax Number",
                                template: "Telfx"
                            }
                        ],
                        entitySet: "/f4ekgrpSet",
                        filters: ["Eknam"],
                        searchFields: [
                            "Eknam", "Ektel", "Telfx"
                        ],
                        key: "Ekgrp"
                    };
                    break;
                case "Matkl":
                case "matkl": t = {
                        cols: [
                            {
                                label: "Material Group",
                                template: "Matkl",
                                width: "7rem"
                            }, {
                                label: "Matl Grp Desc.",
                                template: "Wgbez"
                            }, {
                                label: "Mat.Grp Desc. 2",
                                template: "Wgbez60"
                            }, {
                                label: "Language",
                                template: "Spras",
                                value: "EN"
                            }
                        ],
                        entitySet: "/f4matklASet",
                        filters: ["Wgbez"],
                        searchFields: [
                            "Wgbez", "Wgbez60", "Spras"
                        ],
                        key: "Matkl"
                    };
                    break;
                case "Lifnr":
                case "lifnr": t = {
                        cols: [
                            {
                                label: "Vendor",
                                template: "Lifnr"
                            },
                            {
                                label: "Name",
                                template: "Mcod1"
                            },
                            {
                                label: "City",
                                template: "Mcod3"
                            },
                            {
                                label: "Postal Code",
                                template: "Pstlz"
                            }, {
                                label: "Country",
                                template: "Land1"
                            }
                        ],
                        entitySet: "/f4lifnrSet",
                        filters: ["Mcod1"],
                        searchFields: [
                            "Mcod1", "Mcod3", "Pstlz", "Land1"
                        ],
                        key: "Lifnr"
                    };
                    break;
                case "Kalka":
                case "kalka": t = {
                        cols: [
                            {
                                label: "Cost Type",
                                template: "CostType"
                            }, {
                                label: "Description",
                                template: "Description"
                            }
                        ],
                        entitySet: "/f4kalkaSet",
                        filters: ["Description"],
                        searchFields: [],
                        key: "CostType"
                    };
                    break
            }
            return t
        }
    }
});
// # sourceMappingURL=valueHelp.js.map
