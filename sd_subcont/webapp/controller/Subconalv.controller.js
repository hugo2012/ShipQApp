sap.ui.define([
    "sap/ui/model/json/JSONModel",
    "../controller/modules/Base",
    "sap/ui/core/library",
    "../util/Formatter",
    "../custom/Input",
    "com/bosch/rb1m/sd/sd_subcontr/model/models",
    "com/bosch/rb1m/sd/sd_subcontr/util/TablePersoHelper"
], function (JSONModel, BaseController, sapUiCoreLib, Formatter, CustomInput, Models, TablePersoHelper) {
    "use strict";

    var ValueState = sapUiCoreLib.ValueState;

    return BaseController.extend("com.bosch.rb1m.sd.sd_subcontr.controller.Subconalv", {

        /* =========================================================== */
        /* Lifecycle Methods                                           */
        /* =========================================================== */

        onInit: async function () {
            BaseController.prototype.onInit.apply(this);
            
            this._oVM = this.getView().byId("variantManagementSubcon");
            this.oSemanticPage = this.byId("idObjectPage");
            this._oUIDynamicTable = this.byId("tblsubcon");
            this._isSizeLimit = 500;
            this._flagRenderTable = false;

            this.fnInitializeSettingsModel();
            this._oUIDynamicTable.bindRows("subconModel>/ItemsSet");
            this.getRouter().getRoute("Subconalv").attachMatched(this.onRouteMatched, this);
            this._oUIDynamicTable.attachEvent("rowsUpdated", this.onRowsUpdated, this);
            
            await this._initPersonalization();
            await this._loadVariants();
            this._getLoggedInUser();
            /* this.getOwnerComponent().getEventBus().subscribe("SubconalvVariant", "SettingsLayoutChange", function (sChannel, sEvent, oData) {
                var aStateModel = oData.currentState;
                debugger
               // that.fnHandleChangeItem(aToUpdateItem, bIsMode);
                // debugger;
            }) */
        },

        onExit: function () {},

        fnInitializeSettingsModel: function () {
            var oSubconModel = new JSONModel({
                languages: [],
                RowsHeader: [],
                RowsItems: [],
                ItemsSet: [],
                editEnable: false,
                createEnable: false,
                operationMode: "",
                dynamicTableTitle: "",
                bOnCreate: false,
                bDataFound: false,
                dynamicForm: [],
                deepDynamicTable: {},
                ModeChange: "",
                oDataDeepPayload: {},
                FieldsSetInlineCount: [],
                upDateError: false,
                isChanged: false,
                bDisplayEnable: false,
                itemsChangedError: [],
                isErrDelQty: false
            });
            this.setModel(oSubconModel, "subconModel");

            var oViewModel = new JSONModel({
                selectedKey: "Default",
                variants: [{ key: "Default", text: "Standard", author: "SAP" }]
            });
            this.getView().setModel(oViewModel, "view");
        },

        /* =========================================================== */
        /* Route & Data Operations                                     */
        /* =========================================================== */

        onRouteMatched: function () {
            var oFilterData = this.getOwnerComponent().getModel("filterCondData").getData();
            if (oFilterData.Plant === undefined) {
                this.onNavBack();
                return;
            } else {
                this.onLoadData(oFilterData);
            }
        },

        navBack: function () {},

        onNavBack: function () {
            var oHistory = sap.ui.core.routing.History.getInstance();
            var sPreviousHash = oHistory.getPreviousHash();
            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                this.getOwnerComponent().getRouter().navTo("TargetMain", {}, true);
            }
        },

        onLoadData: function (oFilterData) {
            var oSubconModel = this.getModel("subconModel");
            oSubconModel.setProperty("/itemsChangedError", []);
            oSubconModel.setProperty("/deepDynamicTable", []);
            oSubconModel.setProperty("/ItemsSet", []);

            var oPayload = this.fnBuildDeepentity();
            oPayload.RunMode = "R";
            this.setBusy(true);

            this.getService().queryProcessDeepEntity(oPayload).then(
                function (oData) {
                    this.setBusy(false);
                    var oDeepTableData = this._fnBuildDeepDynamicTable(oData);
                    oSubconModel.setProperty("/deepDynamicTable", oDeepTableData);

                    if (oData._ItemsNav.length > 0) {
                        oSubconModel.setProperty("/bDisplayEnable", true);
                        this.fnBuildDynamicTableData(oDeepTableData);
                    } else {
                        this.fnBuildDynamicTableData(oDeepTableData);
                        oSubconModel.setProperty("/bDisplayEnable", false);
                        var sErrorMsg = this.getResourceBundle().getText("dialog.error.nodata.found");
                        this._fnHandleErrorExe(sErrorMsg);
                    }
                    this.fnCreateMockData();
                }.bind(this),
                function (oError) {
                    this.setBusy(false);
                    this._fnHandleErrorExe(oError.error.message);
                }.bind(this)
            );
        },

        _extractError: function (oError) {
            let sMessage = "An unexpected error occurred.";
            if (oError && oError.message) {
                sMessage = oError.message;
            }
            if (oError && oError.response && oError.response.body) {
                try {
                    let oBody = JSON.parse(oError.response.body);
                    sMessage = oBody.error.message.value || oBody.error.message;
                } catch (e) {
                    sMessage = oError.response.body;
                }
            }
            return sMessage;
        },

        fnCreateMockData: function () {
            var oSubconModel = this.getModel("subconModel");
            oSubconModel.setProperty("/bDisplayEnable", true);
            var oMockData = Models.fnCreateMockData();
            oSubconModel.setProperty("/deepDynamicTable", oMockData);
            this.fnBuildDynamicTableData(oMockData);
            this.setBusy(false);
        },

        _fnBuildDeepDynamicTable: function (oData) {
            var oStructuredData = { Header: [], Items: [], SubHeader: [], SubItems: [] };
            
            if (oData._HeaderNav && oData._HeaderNav.length > 0) {
                oData._HeaderNav.forEach(element => {
                    if (element.IsMain === true) {
                        oStructuredData.Header.push(element);
                    } else {
                        oStructuredData.SubHeader.push(element);
                    }
                });
            }
            if (oData._ItemsNav && oData._ItemsNav.length > 0) {
                oData._ItemsNav.forEach(element => {
                    if (element.IsMain === true) {
                        oStructuredData.Items.push(element);
                    } else {
                        oStructuredData.SubItems.push(element);
                    }
                });
            }
            return oStructuredData;
        },

        /* =========================================================== */
        /* Table Dynamic Construction                                  */
        /* =========================================================== */

        fnBuildDynamicTableData: function (oData) {
            if (oData.Header.length === 0) {
                this.getModel("subconModel").setProperty("/ItemsSet", []);
                return;
            }

            var aItems = oData.Items;
            var aHeaders = oData.Header;
            var aFilteredItems = [];

            for (var i = 0; i < aItems.length; i++) {
                if (i > this._isSizeLimit) {
                    break;
                }
                aFilteredItems.push(aItems[i]);
            }

            var oTableConfig = { headerDetails: aHeaders, rowDetails: aFilteredItems };
            var aGeneratedDataSet = this._fnGenerateDataSet(oData);
            this.getModel("subconModel").setProperty("/ItemsSet", aGeneratedDataSet);

            this._oUIDynamicTable.setRowMode(sap.ui.table.rowmodes.Type.Auto);
            this._fnBuildTable(oTableConfig);

            //if (this.getModel("subconModel").getProperty("/ItemsSet").length > 0) {
                this.initPersonalization();
            //}
        },

        _fnBuildTable: function (oConfig) {
            this._oUIDynamicTable.destroyColumns();
            var aHeaders = oConfig.headerDetails;

            for (var i = 0; i < aHeaders.length; i++) {
                var sBindingPath = "{subconModel>" + aHeaders[i].HeaderName + "}";
                var sRawPath = "subconModel>" + aHeaders[i].HeaderName;
                let oColumn;

                if (i === 0) {
                    oColumn = new sap.ui.table.Column({
                        width: "3rem",
                        headerMenu: "menu",
                        resizable: true,
                        label: new sap.m.Label({ text: aHeaders[i].HeaderValue, tooltip: aHeaders[i].HeaderValue }),
                        template: new sap.ui.core.Icon({
                            src: { path: sRawPath, formatter: function (val) { return Formatter.statusIcon(val); } },
                            size: "1rem",
                            color: { path: sRawPath, formatter: function (val) { return Formatter.statusColor(val); } },
                            tooltip: { path: sRawPath, formatter: function (val) { return Formatter.statusText(val); } }
                        })
                    });
                    oColumn.data("p13nKey", aHeaders[i].HeaderName);
                    this._oUIDynamicTable.addColumn(oColumn);
                } else {
                    switch (aHeaders[i].HeaderName) {
                        case "IsMain":
                        case "RootId":
                        case "ParentId":
                        case "MainIndex":
                        case "HeaderIndex":
                        case "ItemsIndex":
                        case "EditDelQty":
                            oColumn = new sap.ui.table.Column({
                                width: aHeaders[i].HeaderName === "IsMain" ? "auto" : "100%",
                                visible: aHeaders[i].Visible,
                                headerMenu: "menu",
                                resizable: true,
                                label: new sap.m.Label({ text: aHeaders[i].HeaderValue, tooltip: aHeaders[i].HeaderValue }),
                                template: new sap.m.Text({ text: sBindingPath })
                            });
                            break;
                        case "BEN":
                            oColumn = new sap.ui.table.Column({
                                width: "100%",
                                visible: true,
                                headerMenu: "menu",
                                resizable: true,
                                label: new sap.m.Label({ text: aHeaders[i].HeaderValue, tooltip: aHeaders[i].HeaderValue }),
                                template: new sap.m.Text({ text: sBindingPath })
                            });
                            break;
                        default:
                            let sWidth = "5rem";
                            if (sap.ui.Device.resize.width >= 585 && sap.ui.Device.resize.height >= 456) {
                                sWidth = "100%";
                            } else {
                                sWidth = this._getWidthByKey(aHeaders[i].HeaderName, sWidth);
                            }

                            if (aHeaders[i].HeaderName !== "SHIP_TO") {
                                switch (aHeaders[i].HeaderName) {
                                    case "STOCK":
                                        oColumn = new sap.ui.table.Column({
                                            width: sWidth,
                                            headerMenu: "menu",
                                            resizable: true,
                                            label: new sap.m.Label({ text: aHeaders[i].HeaderValue, tooltip: aHeaders[i].HeaderValue }),
                                            template: new sap.m.Link({
                                                text: {
                                                    parts: [{ path: sRawPath }, { path: "subconModel>IsMain" }, { path: "subconModel>RootId" }],
                                                    formatter: function (val, isMain, rootId) {
                                                        this.removeStyleClass("cussapMLnkSubtle");
                                                        this.removeStyleClass("myCustomLinkClass");
                                                        if (Formatter.fnFormatNumericRet(val, isMain, rootId) === true) {
                                                            this.addStyleClass("cussapMLnkSubtle");
                                                        } else {
                                                            this.addStyleClass("myCustomLinkClass");
                                                        }
                                                        return Formatter.fnFormatNumeric(val, isMain, rootId);
                                                    }
                                                },
                                                press: function (oEvent) { this._fnHandleLinkPress(oEvent); }.bind(this),
                                                subtle: false
                                            })
                                        });
                                        break;
                                    case "SUPP_NO":
                                        oColumn = new sap.ui.table.Column({
                                            width: sWidth,
                                            headerMenu: "menu",
                                            resizable: true,
                                            label: new sap.m.Label({ text: aHeaders[i].HeaderValue, tooltip: aHeaders[i].HeaderValue }),
                                            template: new sap.m.Link({
                                                text: {
                                                    parts: [{ path: sRawPath }, { path: "subconModel>IsMain" }, { path: "subconModel>RootId" }],
                                                    formatter: function (val, isMain, rootId) {
                                                        this.removeStyleClass("cussapMLnkSubtle");
                                                        if (isMain === true) {
                                                            this.addStyleClass("cussapMLnkSubtle");
                                                        }
                                                        return Formatter.fnFormatNumeric(val, isMain, rootId);
                                                    }
                                                },
                                                press: function (oEvent) { this._fnHandleLinkSupplierPress(oEvent); }.bind(this),
                                                subtle: false
                                            })
                                        });
                                        break;
                                    default:
                                        oColumn = new sap.ui.table.Column({
                                            width: sWidth,
                                            headerMenu: "menu",
                                            resizable: true,
                                            label: new sap.m.Label({ text: aHeaders[i].HeaderValue, tooltip: aHeaders[i].HeaderValue }),
                                            template: new sap.m.Text({ text: sBindingPath })
                                        });
                                }
                            } else {
                                oColumn = new sap.ui.table.Column({
                                    width: sWidth,
                                    headerMenu: "menu",
                                    resizable: true,
                                    label: new sap.m.Label({ text: aHeaders[i].HeaderValue, tooltip: aHeaders[i].HeaderValue }),
                                    template: new CustomInput({
                                        value: sBindingPath,
                                        type: {
                                            parts: [{ path: sRawPath }, { path: "subconModel>IsMain" }, { path: "subconModel>RootId" }, { path: "subconModel>EditDelQty" }],
                                            formatter: function (val, isMain, rootId, bEditDel) {
                                                this.removeStyleClass("noneEdit");
                                                if (bEditDel === false && isMain === false && rootId !== 99) {
                                                    this.addStyleClass("noneEdit");
                                                    return sap.m.InputType.Number;
                                                } else {
                                                    return Formatter.fnFormatType(val, isMain, rootId);
                                                }
                                            }
                                        },
                                        editable: {
                                            parts: [{ path: "subconModel>EditDelQty" }, { path: "subconModel>RootId" }],
                                            formatter: function (bEditDel, rootId) {
                                                if (rootId === 99) { return false; }
                                                return !!bEditDel;
                                            }
                                        },
                                        liveChange: function (oEvent) {
                                            Formatter._fnValidateNumber(oEvent);
                                            this._fnCheckQty(oEvent);
                                        }.bind(this),
                                        submit: function (oEvent) { this._fnCheckQty(oEvent); }.bind(this),
                                        maxLength: 20,
                                        inputColorMode: { normal: "#f7f7f7", edit: "#ffffff", fixed: "#e8eff6", assembly: "#F9EFDB", noneEdit: "#a9b4be" }
                                    })
                                });
                            }
                    }
                    oColumn.data("p13nKey", aHeaders[i].HeaderName);
                    this._oUIDynamicTable.addColumn(oColumn);
                }
            }
            this._oUIDynamicTable.setFixedColumnCount(1);
        },

        _getWidthByKey: function (sKey, sDefaultWidth) {
            const oColumnConfig = this._aColumnConfig.find(item => item.key === sKey);
            return oColumnConfig ? oColumnConfig.width : sDefaultWidth;
        },

        /* =========================================================== */
        /* Table Personalization / Variant Methods                     */
        /* =========================================================== */

        initPersonalization: function () {
            this._aColumnConfig = [
                { key: "TRAFF_LGT", label: "Traffic Light", visible: true, order: 1, width: "3rem", selected: true },
                { key: "SUPP_NO", label: "Supplier Number", visible: true, order: 2, width: "5rem", selected: true },
                { key: "SUPP_NAME", label: "Supplier Name", visible: true, order: 3, width: "5rem", selected: true },
                { key: "SUPP_CITY", label: "Supplier City", visible: true, order: 4, width: "5rem", selected: true },
                { key: "SUPP_CTRY", label: "Supplier Country", visible: true, order: 5, width: "4rem", selected: true },
                { key: "PO_NO", label: "Purchase Document", visible: true, order: 6, width: "5rem", selected: true },
                { key: "ASSE_PRD", label: "Assembly Product", visible: true, order: 7, width: "8rem", selected: true },
                { key: "PRD_DESCR", label: "Product Description", visible: true, order: 8, width: "8rem", selected: true },
                { key: "COMPONENT", label: "Component", visible: true, order: 9, width: "8rem", selected: true },
                { key: "COMP_DESCR", label: "Component Description", visible: true, order: 10, width: "8rem", selected: true },
                { key: "STOCK", label: "Stock", visible: true, order: 11, width: "5rem", selected: true },
                { key: "UOM", label: "Unit Of Measure", visible: true, order: 12, width: "4rem", selected: true },
                { key: "SUM_HU", label: "Sum. HU", visible: true, order: 13, width: "5rem", selected: true },
                { key: "STOCK_SUPP", label: "Stock At Supplier", visible: true, order: 14, width: "5rem", selected: true },
                { key: "BEN", label: ".", visible: true, order: 14, width: "3rem", selected: true },
                { key: "DEMAND", label: "Demand", visible: true, order: 15, width: "5rem", selected: true },
                { key: "SHIP_TO", label: "Ship To Party", visible: true, order: 16, width: "7rem", selected: true }
            ];
            //var oMainService = this.getOwnerComponent().getModel("mainService");
            var oTable = this._oUIDynamicTable; 
            var self = this;

            // --- CREATE A UNIFIED PERSONALIZATION PROVIDER ---
            var oUnifiedProvider = {
                // 1. The Dialog calls this to read the current layout structure
                getPersData: function () {
                    var oDeferred = new jQuery.Deferred();
                    const oViewModel = self.getView().getModel("view"); 
                    const aVariants = oViewModel.getProperty("/variants") || []; 
                    const sSelectedKey = oViewModel.getProperty("/selectedKey"); 
                    
                    // Find active variant profile
                    var oActiveVariant = aVariants.find(function(v) { return v.key === sSelectedKey; });
                    
                    if (oActiveVariant && oActiveVariant.state && oActiveVariant.state.Columns) {
                        // Return columns data formatted natively for the dialog structure
                        oDeferred.resolve({
                            aColumns: oActiveVariant.state.Columns
                        });
                    } else {
                        // Fallback to default setup if no custom variant is selected
                        oDeferred.resolve({
                            aColumns: self._aColumnConfig.map(function(c) {
                                return { id: c.key, order: c.order, visible: c.visible };
                            })
                        });
                    }
                    return oDeferred.promise();
                },

                // 2. This prevents the internal dialog from saving independently into standard UI5 local storage
                setPersData: function (oBundleData) {
                    var oDeferred = new jQuery.Deferred();
                    
                    // Flag the main control as modified so the user can save it on the main UI screen
                    if (self._oVM) { 
                        self._oVM.setModified(true);
                    }
                    
                    oDeferred.resolve();
                    return oDeferred.promise();
                }
            };

            // --- INITIALIZE PERSO HELPER WITH THE UNIFIED PROVIDER ---
            // Pass our inline provider object directly instead of a standalone service string
            this._oSubconPersoHelper = new TablePersoHelper(oTable, this._aColumnConfig, oUnifiedProvider, "Default"); 
            
            // Attach the confirm handler to process runtime filters/sorting logic
            if (this._oSubconPersoHelper.getController) {
                this._oSubconPersoHelper.getController().attachConfirm(this.onPersoDialogApplied, this);
            }
        },
        onPersoDialogApplied: function () {
           if (this._oVM) { 
                this._oVM.setModified(true);
            }
            
            // Extract values applied from dialog explicitly if parameters are offered
            var aFilters = oEvent.getParameter("filters") || [];
            var aSorters = oEvent.getParameter("sorters") || [];
            
            if (aFilters.length > 0 || aSorters.length > 0) {
                this.onTablePersoApplyRules(aFilters, aSorters); 
            }
        },
        openPersoDialog: function () {
            if (this._oSubconPersoHelper) {
                this._oSubconPersoHelper.openDialog("column");
            }
        },

        _getKey: function (oControl) {
            return oControl.data("p13nKey");
        },

        handleStateChange: function (oEvent) {
            const oTable = oEvent.getParameter("control");
            const oState = oEvent.getParameter("state");
            if (!oState) { return; }

            oTable.getColumns().forEach(function (oCol) {
                oCol.setVisible(false);
            });

            oState.Columns.forEach(function (oStateCol, iIndex) {
                const oTargetColumn = oTable.getColumns().find(oCol => oCol.data("p13nKey") === oStateCol.key);
                var aHiddenKeys = ["IsMain", "RootId", "ParentId", "MainIndex", "HeaderIndex", "ItemsIndex", "EditDelQty"];
                
                if (aHiddenKeys.includes(oStateCol.key)) {
                    oTargetColumn.setVisible(false);
                } else {
                    oTargetColumn.setVisible(true);
                }
                oTable.removeColumn(oTargetColumn);
                oTable.insertColumn(oTargetColumn, iIndex);
            });
        },

        /* =========================================================== */
        /* UI and Formatting Logic                                     */
        /* =========================================================== */

        onRowsUpdated: function (oEvent) {
            const oTable = oEvent.getSource();
            const aRows = oTable.getRows();
            var aItemsSet = this.getModel("subconModel").getProperty("/ItemsSet");
            let oBinding = oTable.getBinding("rows");

            if (aItemsSet.length < 1) { return; }
            var iMaxRows = aRows.length;
            if (aItemsSet.length < iMaxRows) {
                iMaxRows = aItemsSet.length;
            }

            for (var i = 0; i < iMaxRows; i++) {
                var oRow = aRows[i];
                var oContext = oRow.getRowBindingContext();
                if (!oContext) { continue; }

                let iRowIndex = oContext.sPath.split("/")[2];
                var oRowObject = oBinding.getAllCurrentContexts()[iRowIndex].getObject();
                var oDomRow = oRow.$();
                
                oDomRow.removeClass("assemblyPrd");
                var sSelector = "#" + oTable.getId() + "-rowsel" + i;
                $(sSelector).removeClass("hideCheckbox");

                oTable.getColumns().forEach(function (oCol) {
                    let sKey = oCol.data("p13nKey");
                    let oCell = oRow.getCells()[oTable.indexOfColumn(oCol)];
                    if (oCell) {
                        var oTd = oCell.$().closest(".sapUiTableDataCell");
                        var oInner = oCell.$().closest(".sapUiTableCellInner");
                        oTd.removeClass("subHeader");
                        oInner.removeClass("subHeader");
                        oInner.removeClass("cussapMLnkSubtle");

                        if (oRowObject["IsMain"] !== true && oRowObject["RootId"] === 99) {
                            var aCoreCols = ["TRAFF_LGT", "SUPP_NO", "SUPP_NAME", "SUPP_CITY", "SUPP_CTRY"];
                            if (!aCoreCols.includes(sKey)) {
                                oTd.addClass("subHeader");
                                oInner.addClass("subHeader");
                                if (sKey === "STOCK") {
                                    oInner.addClass("cussapMLnkSubtle");
                                }
                            }
                        }
                    }
                });

                if (oRowObject["IsMain"] === true) {
                    oDomRow.addClass("assemblyPrd");
                }
            }
        },

        _fnHandleLinkPress: function (oEvent) {
            if (oEvent.getSource().getParent().getRowBindingContext()) {
                let oContext = oEvent.getSource().getParent().getRowBindingContext();
                let iIndex = oContext.sPath.split("/")[2];
                let oRowData = this._oUIDynamicTable.getBinding("rows").getAllCurrentContexts()[iIndex].getObject();
                var oFilterData = this.getOwnerComponent().getModel("filterCondData").getData();
                
                let sShippingPoint = oFilterData.ShippingPoint;
                if (oRowData["RootId"] === 99 && oRowData["IsMain"] === "IsMain") {
                    return;
                } else {
                    let sBaseUrl = "#OutboundDelivery-createForSOSchedInWebGUI?sap-ui-tech-hint=GUI&";
                    let sParam1 = "ST_VSTEL-LOW=" + sShippingPoint;
                    let sParam2 = "ST_MATNR-LOW=" + oRowData["COMPONENT"];
                    let sRedirectUrl = this._startUpParemeters._navURL + sBaseUrl + sParam1 + ";" + sParam2;
                    sap.m.URLHelper.redirect(sRedirectUrl, true);
                }
            }
        },

        _fnHandleLinkSupplierPress: function (oEvent) {
            if (oEvent.getSource().getParent().getRowBindingContext()) {
                let oContext = oEvent.getSource().getParent().getRowBindingContext();
                let iIndex = oContext.sPath.split("/")[2];
                let oRowData = this._oUIDynamicTable.getBinding("rows").getAllCurrentContexts()[iIndex].getObject();
                
                if (oRowData["RootId"] === 99 && oRowData["IsMain"] === "IsMain") {
                    return;
                } else {
                    let sBaseUrl = "#Supplier-manage?sap-ui-tech-hint=GUI&";
                    let sParam = "BusinessPartner=" + oRowData["SUPP_NO"];
                    let sRedirectUrl = this._startUpParemeters._navURL + sBaseUrl + sParam;
                    sap.m.URLHelper.redirect(sRedirectUrl, true);
                }
            }
        },

        _fnCheckQty: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            if (sValue && sValue.length > 0) {
                let oContext = oEvent.getSource().getParent().getRowBindingContext();
                let iIndex = oContext.sPath.split("/")[2];
                let oRowData = this._oUIDynamicTable.getBinding("rows").getAllCurrentContexts()[iIndex].getObject();
                
                let fInputQty = parseFloat(sValue);
                let fStock = parseFloat(oRowData["STOCK"]);
                let fMaxAllowed = fStock + 0;
                let oErrInfo = {};

                if (fInputQty > fMaxAllowed) {
                    oEvent.getSource().setValueState(ValueState.Error);
                    let sDescr = oRowData["COMP_DESCR"];
                    let sStockSupp = oRowData["STOCK_SUPP"];
                    let sValMsg = this.getModel("i18n").getProperty("dialog.error.validation.itemDelQty");
                    
                    sValMsg = sValMsg.replace(/&1/g, sDescr).replace(/&2/g, sStockSupp).replace(/&3/g, fMaxAllowed);
                    oEvent.getSource().setValueStateText(sValMsg);

                    var aErrors = this.getModel("subconModel").getProperty("/itemsChangedError");
                    oErrInfo.index = iIndex;
                    oErrInfo.isErrDelQty = true;

                    let bExists = false;
                    aErrors.forEach((err, i) => {
                        if (err.index === oErrInfo.index) {
                            bExists = true;
                            aErrors[i] = oErrInfo;
                        }
                    });

                    if (!bExists) { aErrors.push(oErrInfo); }
                    this.getModel("subconModel").setProperty("/itemsChangedError", aErrors);
                } else {
                    oEvent.getSource().setValueState(ValueState.None);
                    this.getModel("subconModel").setProperty(oContext.sPath + "/SHIP_TO", sValue);
                    
                    var aErrors = this.getModel("subconModel").getProperty("/itemsChangedError");
                    oErrInfo.index = iIndex;
                    oErrInfo.isErrDelQty = false;

                    let bExists = false;
                    aErrors.forEach((err, i) => {
                        if (err.index === oErrInfo.index) {
                            bExists = true;
                            aErrors[i] = oErrInfo;
                        }
                    });

                    if (!bExists) { aErrors.push(oErrInfo); }
                    this.getModel("subconModel").setProperty("/itemsChangedError", aErrors);
                }
            }
        },

        /* =========================================================== */
        /* Dataset Manipulations & Delivery Creation                   */
        /* =========================================================== */

        _fnGenerateDataSet: function (oData) {
            var aItems = oData.Items;
            var aHeaders = oData.Header;
            var aSubHeaders = oData.SubHeader;
            var aSubItems = oData.SubItems;
            var aTruncatedSubItems = [];
            var aTruncatedItems = [];

            for (let i = 0; i < aSubItems.length; i++) {
                if (i > this._isSizeLimit) { break; }
                aTruncatedSubItems.push(aSubItems[i]);
            }
            for (let i = 0; i < aItems.length; i++) {
                if (i > this._isSizeLimit) { break; }
                aTruncatedItems.push(aItems[i]);
            }

            return this.fnReGenerateOdataSet(aHeaders, aTruncatedItems, aSubHeaders, aTruncatedSubItems);
        },

        fnReGenerateOdataSet: function (aHeaders, aItems, aSubHeaders, aSubItems) {
            let aResult = [];
            var aIndexMap = [];

            for (let i = 0; i < aItems.length; i++) {
                let iCounter = 0;
                var oMainRow = [];
                var oMockHeaderRow = [];

                aHeaders.forEach(header => {
                    iCounter++;
                    let sPropName = header.HeaderName;
                    let sColKey = "Col" + header.HeaderIndex;
                    oMainRow[sPropName] = aItems[i][sColKey].trimStart();

                    if (iCounter === 1) {
                        oMockHeaderRow[sPropName] = aSubHeaders[0].HeaderValue;
                        aIndexMap[sColKey] = sPropName;
                    } else if (iCounter >= 6 && iCounter < 18) {
                        oMockHeaderRow[sPropName] = aSubHeaders[iCounter - 5].HeaderValue;
                        aIndexMap[sColKey] = sPropName;
                    } else if (iCounter >= 18) {
                        switch (iCounter) {
                            case 18: sPropName = "IsMain"; oMainRow[sPropName] = aItems[i][sPropName]; oMockHeaderRow[sPropName] = sPropName; aIndexMap[sColKey] = sPropName; break;
                            case 19: sPropName = "RootId"; oMainRow[sPropName] = aItems[i][sPropName].trimStart(); oMockHeaderRow[sPropName] = 99; aIndexMap[sColKey] = sPropName; break;
                            case 20: sPropName = "ParentId"; oMainRow[sPropName] = aItems[i][sPropName].trimStart(); oMockHeaderRow[sPropName] = sPropName; aIndexMap[sColKey] = sPropName; break;
                            case 21: sPropName = "MainIndex"; oMainRow[sPropName] = aItems[i][sPropName]; oMockHeaderRow[sPropName] = sPropName; aIndexMap[sColKey] = sPropName; break;
                            case 22: sPropName = "HeaderIndex"; oMainRow[sPropName] = aItems[i][sPropName]; oMockHeaderRow[sPropName] = sPropName; aIndexMap[sColKey] = sPropName; break;
                            case 23: sPropName = "ItemsIndex"; oMainRow[sPropName] = aItems[i][sPropName]; oMockHeaderRow[sPropName] = sPropName; aIndexMap[sColKey] = sPropName; break;
                            case 24: sPropName = "EditDelQty"; oMainRow[sPropName] = aItems[i][sPropName]; oMockHeaderRow[sPropName] = sPropName; aIndexMap[sColKey] = sPropName; break;
                        }
                    }
                });

                aResult.push(oMainRow);
                aResult.push(oMockHeaderRow);

                for (let j = 0; j < aSubItems.length; j++) {
                    var oSubRow = [];
                    let bMatchesParent = false;

                    aSubHeaders.forEach(subHeader => {
                        let sColPos = "Col" + subHeader.MainPosition;
                        if (oMainRow["RootId"] === aSubItems[j]["ParentId"]) {
                            oSubRow[aIndexMap[sColPos]] = aSubItems[j][sColPos].trimStart();
                            let sFlag = "";
                            switch (subHeader.MainPosition) {
                                case 18: sFlag = "IsMain"; oSubRow[aIndexMap[sColPos]] = aSubItems[j][sFlag]; break;
                                case 19: sFlag = "RootId"; oSubRow[aIndexMap[sColPos]] = aSubItems[j][sFlag].trimStart(); break;
                                case 20: sFlag = "ParentId"; oSubRow[aIndexMap[sColPos]] = aSubItems[j][sFlag].trimStart(); break;
                                case 21: sFlag = "MainIndex"; oSubRow[aIndexMap[sColPos]] = aSubItems[j][sFlag]; break;
                                case 22: sFlag = "HeaderIndex"; oSubRow[aIndexMap[sColPos]] = aSubItems[j][sFlag]; break;
                                case 23: sFlag = "ItemsIndex"; oSubRow[aIndexMap[sColPos]] = aSubItems[j][sFlag]; break;
                                case 24: sFlag = "EditDelQty"; oSubRow[aIndexMap[sColPos]] = aSubItems[j][sFlag]; break;
                            }
                            bMatchesParent = true;
                        }
                    });
                    if (bMatchesParent === true) {
                        aResult.push(oSubRow);
                    }
                }
            }
            return aResult;
        },

        onRowSelectionChange: function (oEvent) {
            var oSubconModel = this.getModel("subconModel");
            if (oEvent.getSource().getSelectedIndices().length >= 1) {
                oSubconModel.setProperty("/createEnable", true);
                oSubconModel.setProperty("/bDisplayEnable", true);
            } else {
                oSubconModel.setProperty("/createEnable", false);
                oSubconModel.setProperty("/bDisplayEnable", false);
            }
        },

        onCrtDlvr: function () {
            var oPayload = this.fnBuildDeepentity();
            var aSelectedIndices = this._oUIDynamicTable.getSelectedIndices();
            var aItemsSet = this.getModel("subconModel").getProperty("/ItemsSet");
            var aErrors = this.getModel("subconModel").getProperty("/itemsChangedError");
            
            let bHasErrors = false;
            let sErrorMsg = "";
            let aErrorList = [];

            if (aErrors.length > 0) {
                for (let i = 0; i < aErrors.length; i++) {
                    if (aErrors[i]["isErrDelQty"] === true) {
                        bHasErrors = true;
                        sErrorMsg = this.getResourceBundle().getText("dialog.error.validation.itemDelQty");
                        let sCompDescr = aItemsSet[aErrors[i]["index"]]["COMP_DESCR"];
                        let sStockSupp = aItemsSet[aErrors[i]["index"]]["STOCK_SUPP"];
                        let fStock = parseFloat(aItemsSet[aErrors[i]["index"]]["STOCK"]);
                        let fTotal = fStock + 0;
                        
                        sErrorMsg = sErrorMsg.replace(/&1/g, sCompDescr).replace(/&2/g, sStockSupp).replace(/&3/g, fTotal);
                        aErrorList.push(sErrorMsg);
                    }
                }
                if (bHasErrors === true) {
                    sErrorMsg = this.getResourceBundle().getText("dialog.error.validation.input.itemDelQty");
                    this.showMultileLineWarningMessageBox(sErrorMsg, aErrorList, "E");
                    return;
                }
            }

            var oDeepTable = this.getModel("subconModel").getProperty("/deepDynamicTable");
            let iCount = 0;

            for (let i = 0; i < aSelectedIndices.length; i++) {
                var oRowNav = {};
                var oSelectedRow = aItemsSet[aSelectedIndices[i]];

                if (oSelectedRow.IsMain === true) {
                    oDeepTable.Header.forEach(header => {
                        iCount++;
                        var sColKey = "Col" + header.HeaderIndex;
                        if (parseInt(header.HeaderIndex) >= 18) {
                            oRowNav[header.HeaderName] = aItemsSet[aSelectedIndices[i]][header.HeaderName];
                        } else {
                            oRowNav[sColKey] = aItemsSet[aSelectedIndices[i]][header.HeaderName];
                        }
                    });
                    oPayload._ItemsNav.push(oRowNav);
                }

                aItemsSet.forEach(item => {
                    let oSubRowNav = {};
                    let bValidItem = false;
                    if (item.ParentId === oSelectedRow.RootId && item.IsMain === false && oSelectedRow.IsMain === true && oSelectedRow.RootId !== 99) {
                        oDeepTable.Header.forEach(header => {
                            iCount++;
                            var sColKey = "Col" + header.HeaderIndex;
                            if (parseInt(header.HeaderIndex) >= 18) {
                                oSubRowNav[header.HeaderName] = item[header.HeaderName];
                            } else {
                                if (header.HeaderName === "SHIP_TO") {
                                    if (parseFloat(item[header.HeaderName]) >= 1 && item["EditDelQty"] === true && item["PO_NO"] === "") {
                                        bValidItem = true;
                                    }
                                }
                                oSubRowNav[sColKey] = item[header.HeaderName];
                            }
                        });
                        if (bValidItem === true) {
                            oPayload._ItemsNav.push(oSubRowNav);
                        }
                    }
                });
            }

            if (oPayload._ItemsNav.length < 2) {
                oPayload._ItemsNav = [];
                sErrorMsg = this.getResourceBundle().getText("dialog.error.validation.input.itemDelQty");
                this._fnHandleErrorExe(sErrorMsg);
                return;
            }

            oPayload._HeaderNav = oDeepTable.Header;
            oPayload.RunMode = "C";

            if (oPayload._ItemsNav.length > 0) {
                this.setBusy(true);
                this.getService().postProcessCreateDeepEntity(oPayload).then(
                    function (oResponse) {
                        this.setBusy(false);
                        let aMessages = oResponse._Message;
                        let sMsgType = aMessages[0].MsgType;
                        let sFinalMsg = "";

                        if (sMsgType === "S") {
                            sFinalMsg = this.getResourceBundle().getText("dialog.success.create.delivery.complete");
                        } else {
                            sFinalMsg = this.getResourceBundle().getText("dialog.error.create.delivery.complete");
                        }
                        this.showMultileLineSuccessMessageBox(sFinalMsg, aMessages, sMsgType);

                        let oUpdatedDeepTable = this._fnBuildDeepDynamicTable(oResponse);
                        if (oUpdatedDeepTable.Items.length > 0 && sMsgType === "S") {
                            var aNewDataSet = this._fnGenerateDataSet(oUpdatedDeepTable);
                            
                            for (let i = 0; i < aNewDataSet.length; i++) {
                                var oNewItem = aNewDataSet[i];
                                for (let j = 0; j < aItemsSet.length; j++) {
                                    if (oNewItem["IsMain"] === true && oNewItem["RootId"] === aItemsSet[j]["RootId"]) {
                                        aItemsSet[j]["TRAFF_LGT"] = oNewItem["TRAFF_LGT"];
                                        aItemsSet[j]["STOCK"] = oNewItem["STOCK"];
                                        aItemsSet[j]["SUM_HU"] = oNewItem["SUM_HU"];
                                        aItemsSet[j]["STOCK_SUPP"] = oNewItem["STOCK_SUPP"];
                                        aItemsSet[j]["DEMAND"] = oNewItem["DEMAND"];
                                        aItemsSet[j]["SHIP_TO"] = oNewItem["SHIP_TO"];
                                        break;
                                    }
                                }

                                aItemsSet.forEach((item, index) => {
                                    if (item.ParentId === oNewItem.ParentId && oNewItem.RootId !== 99 && oNewItem["IsMain"] === false &&
                                        item.MainIndex === oNewItem.MainIndex && item.HeaderIndex === oNewItem.HeaderIndex &&
                                        item.ItemsIndex === oNewItem.ItemsIndex && item["IsMain"] === false) {
                                        
                                        aItemsSet[index]["TRAFF_LGT"] = oNewItem["TRAFF_LGT"];
                                        aItemsSet[index]["STOCK"] = oNewItem["STOCK"];
                                        aItemsSet[index]["SUM_HU"] = oNewItem["SUM_HU"];
                                        aItemsSet[index]["STOCK_SUPP"] = oNewItem["STOCK_SUPP"];
                                        aItemsSet[index]["DEMAND"] = oNewItem["DEMAND"];
                                        aItemsSet[index]["SHIP_TO"] = oNewItem["SHIP_TO"];
                                        aItemsSet[index]["PO_NO"] = oNewItem["PO_NO"];
                                        aItemsSet[index]["EditDelQty"] = oNewItem["EditDelQty"];
                                    }
                                });
                            }
                            this.getModel("subconModel").setProperty("/ItemsSet", aItemsSet);
                            this._oUIDynamicTable.getModel("subconModel").refresh(true);
                        }
                    }.bind(this),
                    function (oError) {
                        this.setBusy(false);
                        this._fnHandleErrorExe(oError.error.message);
                    }.bind(this)
                );
            } else {
                this._fnHandleErrorExe(this.getResourceBundle().getText("dialog.infor.nodata.selected"));
            }
        },

        fnBuildDeepentity: function () {
            var oEntity = {
                MainId: 1, Title: "", RunMode: "C", Plant: "", ShipPoint: "", WareHouNo: "", Skip: 0, Top: 0,
                _HeaderNav: [], _ItemsNav: [], _VendorNav: [], _PurOrdNav: [], _ReqDatNav: [], _StorTyNav: [],
                _StorBiNav: [], _AssePrNav: [], _CompoNav: [], _Message: [], prefillDelQty: "", componentstock: ""
            };
            var oFilterData = this.getOwnerComponent().getModel("filterCondData").getData();
            
            oEntity.Plant = oFilterData.Plant;
            oEntity.ShipPoint = oFilterData.ShippingPoint;
            oEntity._VendorNav = oFilterData.Vendor;
            oEntity._PurOrdNav = oFilterData.PurOrder;
            oEntity._ReqDatNav = oFilterData.RequestDate;
            oEntity.WareHouNo = oFilterData.WareHouse;
            oEntity._StorTyNav = oFilterData.Stor_Type;
            oEntity._StorBiNav = oFilterData.Stor_Bin;
            oEntity._AssePrNav = oFilterData.Assembly_Prod;
            oEntity._CompoNav = oFilterData.Component;
            oEntity.Top = this._isSizeLimit;
            oEntity.prefillDelQty = oFilterData.prefillDelQty;
            oEntity.componentstock = oFilterData.componentstock;
            
            return oEntity;
        },

        /* =========================================================== */
        /* External Navigations                                        */
        /* =========================================================== */

        onStockOvr: function () {
            var aSelectedIndices = this._oUIDynamicTable.getSelectedIndices();
            let aContexts = this._oUIDynamicTable.getBinding("rows").getAllCurrentContexts();
            var iFirstSelection = aSelectedIndices[0];
            
            var oFilterData = this.getOwnerComponent().getModel("filterCondData").getData();
            let sPlant = oFilterData.Plant;
            let oRowObj = aContexts[iFirstSelection].getObject();

            let sTarget = "#Material-displayStockOverviewInWebGUI?sap-ui-tech-hint=GUI&";
            let sMatParam = "Material=" + oRowObj["COMPONENT"];
            let sPlantParam = "Plant=" + sPlant;
            let sSuffix = ";DYNP_OKCODE=ONLI";
            let sFinalUrl = this._startUpParemeters._navURL + sTarget + sMatParam + ";" + sPlantParam + sSuffix;
            
            sap.m.URLHelper.redirect(sFinalUrl, true);
        },

        onStockOrRqmts: function () {
            var aSelectedIndices = this._oUIDynamicTable.getSelectedIndices();
            let aContexts = this._oUIDynamicTable.getBinding("rows").getAllCurrentContexts();
            var iFirstSelection = aSelectedIndices[0];
            
            var oFilterData = this.getOwnerComponent().getModel("filterCondData").getData();
            let sPlant = oFilterData.Plant;
            let oRowObj = aContexts[iFirstSelection].getObject();

            let sTarget = "#MRPMaterial-monitorSupplyAndDemand?sap-ui-tech-hint=GUI&";
            let sMatParam = "Material=" + oRowObj["COMPONENT"];
            let sPlantParam = "MRPPlant=" + sPlant;
            let sAreaParam = "MRPArea=" + sPlant;
            let sFinalUrl = this._startUpParemeters._navURL + sTarget + sMatParam + ";" + sPlantParam + ";" + sAreaParam;
            
            sap.m.URLHelper.redirect(sFinalUrl, true);
        },

        fnNavigatetoExternalApp: function (sSemanticObject, sAction, oParams) {
            var oCrossAppNav = sap.ushell.Container.getService("CrossApplicationNavigation");
            var sHref = (oCrossAppNav && oCrossAppNav.hrefForExternal({
                target: { semanticObject: sSemanticObject, action: sAction },
                params: oParams
            })) || "";

            if (sHref) {
                var sOrigin = window.location.href.split("#")[0];
                sap.m.URLHelper.redirect(sOrigin + sHref, true);
            } else {
                sap.m.MessageToast.show("Navigation service is not available.");
            }
        },

        /* =========================================================== */
        /* FLP Personalization Shell Services                          */
        /* =========================================================== */

        _getLoggedInUser: async function () {
            try {
                const oUserInfo = await sap.ushell.Container.getServiceAsync("UserInfo");
                this._LoggedUserId = oUserInfo.getId();
            } catch (e) {
                // Handle error siliently or log
            }
        },

        _initPersonalization: async function () {
            const oPersService = await sap.ushell.Container.getServiceAsync("Personalization");
            this._oPersContainer = await new Promise((fnResolve, fnReject) => {
                const oConfig = {
                    keyCategory: oPersService.constants.keyCategory.FIXED_KEY,
                    writeFrequency: oPersService.constants.writeFrequency.LOW,
                    clientStorageAllowed: true
                };
                //SUBCON_ALV_APP_VARIANTS - sdsubcntr_cockpit_alv
                oPersService.getPersonalizationContainer("sdsubcntr_cockpit_alv ", oConfig)
                    .done(fnResolve)
                    .fail(fnReject);
            });
        },

        _loadVariants: async function () {
            const oContainer = this._oPersContainer;
            const aVariants = oContainer.getItemValue("variants") || [];
            const oViewModel = this.getView().getModel("view");
            
            oViewModel.setProperty("/variants", aVariants);
            if (aVariants.length) {
                for (let i = 0; i < aVariants.length; i++) {
                    if (aVariants[i].key === "Default") {
                        oViewModel.setProperty("/selectedKey", aVariants[i].key);
                        this._applyVariant(aVariants[i]);
                        break;
                    }
                }
            } else {
                this._oVM.fireSave();
                oViewModel.setProperty("/selectedKey", "Default");
            }
        },

        _saveVariantsToPers: async function () {
            const oContainer = this._oPersContainer;
            const oViewModel = this.getView().getModel("view");
            const aVariants = oViewModel.getProperty("/variants");
            
            oContainer.setItemValue("variants", aVariants);
            await new Promise((fnResolve, fnReject) => {
                oContainer.save().done(fnResolve).fail(fnReject);
            });
        },
        onVariantSave: async function (oEvent) {
            let sName = oEvent.getParameter("name"); 
            let bOverwrite = oEvent.getParameter("overwrite"); 
            let sKey = oEvent.getParameter("key"); 
            
            const oViewModel = this.getView().getModel("view"); 
            const aVariants = oViewModel.getProperty("/variants") || []; 

            // 1. Get updated personalization state from TablePersoHelper
            var aColumnsState = [];
            var aFiltersState = [];
            var aSortersState = [];

            if (this._oSubconPersoHelper && typeof this._oSubconPersoHelper.getStateModel === "function") {
                const oPersoStateModel = this._oSubconPersoHelper.getStateModel();
                const aPersoColumns = oPersoStateModel.getProperty("/columns") || [];
                
                // Map columns from helper state
                aColumnsState = aPersoColumns.map(function (oCol, iIndex) {
                    return {
                        key: oCol.key || oCol.id,
                        id: oCol.key || oCol.id,
                        visible: oCol.visible,
                        index: oCol.order !== undefined ? oCol.order : iIndex,
                        width: oCol.width || "5rem"
                    };
                });

                aFiltersState = oPersoStateModel.getProperty("/filter") || [];
                aSortersState = oPersoStateModel.getProperty("/sort") || [];
            } else {
                // Fallback to reading directly from UI Table standard columns
                aColumnsState = this._oUIDynamicTable.getColumns().map(function (oCol, iIndex) { 
                    return {
                        key: oCol.data("p13nKey"),
                        id: oCol.data("p13nKey"), 
                        visible: oCol.getVisible(),
                        index: iIndex
                    };
                });
            }

            // 2. Build layout payload matching the expected format
            var oCompleteLayoutPayload = {
                Columns: aColumnsState,
                Filters: aFiltersState,
                Sorters: aSortersState,
                // Also map to array properties (aColumns, aFilters, aSorters) for full compatibility
                aColumns: aColumnsState,
                aFilters: aFiltersState,
                aSorters: aSortersState
            };
            
            // 3. Construct new variant object
            let oNewVariant = {
                key: bOverwrite ? sKey : "variant_" + Date.now(), 
                text: sName, 
                executeOnSelection: true, 
                global: false, 
                state: oCompleteLayoutPayload, 
                changeable: true, 
                remove: true, 
                author: this._LoggedUserId || "user" 
            };

            if (bOverwrite) {
                const iIdx = aVariants.findIndex(item => item.key === sKey); 
                if (iIdx >= 0) { 
                    aVariants[iIdx] = oNewVariant; 
                } 
            } else {
                aVariants.push(oNewVariant); 
            }

            oViewModel.setProperty("/variants", aVariants);
            oViewModel.refresh(true); 
            this._sKey = oNewVariant.key; 
            
            // 4. Save to shared Personalization Container
            await this._saveVariantsToPers(); 
            // 5. Select newly saved variant on main screen
            this.fnSelectVariantByKey(this._sKey); 
           
            // 6. Synchronize layout back down to TablePersoHelper instance
            if (this._oSubconPersoHelper) {
                if (typeof this._oSubconPersoHelper.fetchVariantsFromBackend === "function") {
                    this._oSubconPersoHelper.fetchVariantsFromBackend();
                }
                if (typeof this._oSubconPersoHelper.setPersonalizationData === "function") {
                    this._oSubconPersoHelper.setPersonalizationData(oCompleteLayoutPayload);
                }
            }
             this._oVM.setModified(false); 
        },
        onVariantSave_backup: async function (oEvent) {
            let sName = oEvent.getParameter("name"); 
            let bOverwrite = oEvent.getParameter("overwrite"); 
            let sKey = oEvent.getParameter("key"); 
            
            const oViewModel = this.getView().getModel("view"); 
            const aVariants = oViewModel.getProperty("/variants"); 

            // Capture standard structure array configuration from the UI table
            var aColumnsState = this._oUIDynamicTable.getColumns().map(function (oCol, iIndex) { 
                return {
                    id: oCol.data("p13nKey"), 
                    visible: oCol.getVisible(),
                    index: iIndex
                };
            });

            var oCompleteLayoutPayload = {
                Columns: aColumnsState
            };
            
            let oNewVariant = {
                key: bOverwrite ? sKey : "variant_" + Date.now(), 
                text: sName, 
                executeOnSelection: true, 
                global: false, 
                state: oCompleteLayoutPayload, 
                changeable: true, 
                remove: true, 
                author: this._LoggedUserId 
            };

            if (bOverwrite) {
                const iIdx = aVariants.findIndex(item => item.key === sKey); 
                if (iIdx >= 0) { aVariants[iIdx] = oNewVariant; } 
            } else {
                aVariants.push(oNewVariant); 
            }

            oViewModel.refresh(); 
            this._sKey = oNewVariant.key; 
            
            var self = this;
            await this._saveVariantsToPers(); 
            
            // Select the variant and update the UI container
            this.fnSelectVariantByKey(this._sKey); 
            
            // Refresh the table personalization internal dialog layout instance
            if (this._oSubconPersoHelper && this._oSubconPersoHelper.getController) {
                this._oSubconPersoHelper.getController().refresh();
            }
        },

        onVariantSelect: function (oEvent) {
          const sKey = oEvent.getParameter("key"); 
            const oViewModel = this.getView().getModel("view"); 
            const aVariants = oViewModel.getProperty("/variants"); 
            const oSelected = aVariants.find(item => item.key === sKey); 
            
            if (oSelected) {
                this._applyVariant(oSelected); 
                this._oVM.setModified(false); 
                oViewModel.setProperty("/selectedKey", sKey); 
                
                // Force the Table Settings Dialog to reread the shared getPersData structure
                if (this._oSubconPersoHelper && this._oSubconPersoHelper.getController) {
                    this._oSubconPersoHelper.getController().refresh();
                }
            }
        },

        fnSelectVariantByKey: function (sKey) {
            const oViewModel = this.getView().getModel("view");
            const aVariants = oViewModel.getProperty("/variants");
            const oSelected = aVariants.find(item => item.key === sKey);
            
            if (oSelected) {
                this._applyVariant(oSelected);
                this._oVM.setModified(false);
                oViewModel.setProperty("/selectedKey", oSelected.key);
            }
        },

        onVariantManage: async function (oEvent) {
            const oParams = oEvent.getParameters();
            const aDeleted = oParams.deleted;
            const aRenamed = oParams.renamed;
            const oViewModel = this.getView().getModel("view");
            let aVariants = oViewModel.getProperty("/variants");

            if (aDeleted) {
                aVariants = aVariants.filter(item => !aDeleted.includes(item.key));
            }
            if (aRenamed) {
                aRenamed.forEach(renamedItem => {
                    const oTarget = aVariants.find(item => item.key === renamedItem.key);
                    if (oTarget) { oTarget.text = renamedItem.name; }
                });
            }

            oViewModel.setProperty("/variants", aVariants);
            await this._saveVariantsToPers();
            await this._loadVariants();
        },

     _applyVariant: function (oVariant) {
         if (!oVariant || !oVariant.state) { return; }
    
        var oTable = this._oUIDynamicTable; 
        var oState = oVariant.state;

        // 1. --- APPLY THE VISIBILITY AND ORDER STATE TO THE UI COLUMNS ---
        if (oState.Columns && Array.isArray(oState.Columns)) {
            oTable.getColumns().forEach(function (oCol) { 
                oCol.setVisible(false); 
            });

            oState.Columns.forEach(function (oStateCol, iIndex) {
                const oTargetColumn = oTable.getColumns().find(oCol => oCol.data("p13nKey") === oStateCol.key); 
                var aHiddenKeys = ["IsMain", "RootId", "ParentId", "MainIndex", "HeaderIndex", "ItemsIndex", "EditDelQty"]; 
                
                if (oTargetColumn) {
                    if (aHiddenKeys.includes(oStateCol.key)) { 
                        oTargetColumn.setVisible(false); 
                    } else {
                        oTargetColumn.setVisible(oStateCol.visible !== false);
                    }
                    oTable.removeColumn(oTargetColumn); 
                    oTable.insertColumn(oTargetColumn, iIndex); 
                }
            });
        }

        // 2. --- APPLY FILTERS & SORTERS TO THE ENGINE LOGIC ---
        // If your working personalization rules engine filters/sorts the items array:
        this.onTablePersoApplyRules(oState.Filters || [], oState.Sorters || []); 

        // 3. --- FORCE SYNCHRONIZATION WITH THE PERSO DIALOG ENGINE ---
        // This tells your helper engine to absorb the new state so the internal dialog reflects it
        if (this._oSubconPersoHelper) {
            // Construct standard personalization bundles for the dialog data provider
            var oPersoData = {
                aColumns: oState.Columns || [],
                aFilters: oState.Filters || [],
                aSorters: oState.Sorters || []
            };
            
            // Push state directly down to the helper's internal personalization manager 
          // Push state directly down to the helper's internal personalization manager 
          debugger;  
          if (this._oSubconPersoHelper && typeof this._oSubconPersoHelper.setPersonalizationData === "function") {
                
                this._oSubconPersoHelper.setPersonalizationData(oPersoData);
            }
        }
        },

        /* =========================================================== */
        /* Table Internal Personalization Rules Engine                 */
        /* =========================================================== */

      /*   onTablePersoApplyRules: function (aFilters, aSorters) {
            var oSubconModel = this.getModel("subconModel");
            var oDeepTable = oSubconModel.getProperty("/deepDynamicTable");
            if (!oDeepTable || !oDeepTable.Items) { return; }

            var aItemsCopy = JSON.parse(JSON.stringify(oDeepTable.Items));
            var aSubItemsCopy = JSON.parse(JSON.stringify(oDeepTable.SubItems || []));

            var aFilteredItems = aItemsCopy;
            var aFilteredSubItems = aSubItemsCopy;

            var bHasFilters = aFilters && aFilters.some(function (f) {
                return (f.value1 !== undefined && f.value1 !== null && f.value1 !== "") || (f.values && f.values.length > 0);
            });

            if (bHasFilters) {
                aFilteredItems = aItemsCopy.filter(function (oItem) {
                    var aChildren = aSubItemsCopy.filter(function (oSub) {
                        return String(oSub.ParentId) === String(oItem.RootId);
                    });
                    var bMainMatches = this._evalPersoRowMatches(oItem, aFilters);
                    var bSubMatches = aChildren.some(function (oSub) {
                        return this._evalPersoRowMatches(oSub, aFilters);
                    }.bind(this));
                    return bMainMatches || bSubMatches;
                }.bind(this));

                var aValidRootIds = aFilteredItems.map(function (oItem) { return String(oItem.RootId); });
                aFilteredSubItems = aSubItemsCopy.filter(function (oSub) {
                    return aValidRootIds.indexOf(String(oSub.ParentId)) !== -1;
                });
            }

            if (aSorters && aSorters.length > 0) {
                var oSorterConfig = aSorters[0];
                var sSortKey = oSorterConfig.key;
                var sActualPath = sSortKey;
                var bDescending = oSorterConfig.descending === true || oSorterConfig.descending === "true";
                var oTableInstance = this._oUIDynamicTable || this.byId("tblsubcon");
                
                var oTargetCol = oTableInstance.getColumns().find(function (oCol) {
                    return oCol.data("p13nKey") === sSortKey;
                });

                if (oTargetCol && oTargetCol.getTemplate()) {
                    var oBindingInfo = oTargetCol.getTemplate().getBindingInfo("text") || oTargetCol.getTemplate().getBindingInfo("value");
                    if (oBindingInfo && oBindingInfo.parts && oBindingInfo.parts[0]) {
                        sActualPath = oBindingInfo.parts[0].path;
                    }
                }

                aFilteredItems.sort(function (oLeft, oRight) {
                    var vLeftVal = oLeft[sActualPath];
                    var vRightVal = oRight[sActualPath];
                    
                    if (vLeftVal === undefined || vLeftVal === null) { vLeftVal = ""; }
                    if (vRightVal === undefined || vRightVal === null) { vRightVal = ""; }

                    if (!isNaN(vLeftVal) && !isNaN(vRightVal) && vLeftVal !== "" && vRightVal !== "") {
                        return bDescending ? Number(vRightVal) - Number(vLeftVal) : Number(vLeftVal) - Number(vRightVal);
                    }

                    vLeftVal = String(vLeftVal).toLowerCase();
                    vRightVal = String(vRightVal).toLowerCase();
                    
                    if (vLeftVal < vRightVal) { return bDescending ? 1 : -1; }
                    if (vLeftVal > vRightVal) { return bDescending ? -1 : 1; }
                    return 0;
                });
            }

            var oFinalPayload = {
                Header: oDeepTable.Header,
                SubHeader: oDeepTable.SubHeader,
                Items: aFilteredItems,
                SubItems: aFilteredSubItems
            };
            var aFinalDataSet = this._fnGenerateDataSet(oFinalPayload);
            oSubconModel.setProperty("/ItemsSet", aFinalDataSet);
            oSubconModel.refresh(true);
        }, */
       /*  onTablePersoApplyRules: function (aFilters, aSorters) {
            var oSubconModel = this.getModel("subconModel");
            var oDeepTable = oSubconModel.getProperty("/deepDynamicTable");
            if (!oDeepTable || !oDeepTable.Items) { return; }

            var aItemsCopy = JSON.parse(JSON.stringify(oDeepTable.Items));
            var aSubItemsCopy = JSON.parse(JSON.stringify(oDeepTable.SubItems || []));

            var aFilteredItems = aItemsCopy;
            var aFilteredSubItems = aSubItemsCopy;

            // 1. Filtering Logic (Working)
            var bHasFilters = aFilters && aFilters.some(function (f) {
                return (f.value1 !== undefined && f.value1 !== null && f.value1 !== "") || (f.values && f.values.length > 0);
            });

            if (bHasFilters) {
                aFilteredItems = aItemsCopy.filter(function (oItem) {
                    var aChildren = aSubItemsCopy.filter(function (oSub) {
                        return String(oSub.ParentId) === String(oItem.RootId);
                    });
                    var bMainMatches = this._evalPersoRowMatches(oItem, aFilters);
                    var bSubMatches = aChildren.some(function (oSub) {
                        return this._evalPersoRowMatches(oSub, aFilters);
                    }.bind(this));
                    return bMainMatches || bSubMatches;
                }.bind(this));

                var aValidRootIds = aFilteredItems.map(function (oItem) { return String(oItem.RootId); });
                aFilteredSubItems = aSubItemsCopy.filter(function (oSub) {
                    return aValidRootIds.indexOf(String(oSub.ParentId)) !== -1;
                });
            }

            // 2. Sorting Logic (Updated to Sort Both Items & Sub-Items)
            if (aSorters && aSorters.length > 0) {
                var oSorterConfig = aSorters[0];
                var sSortKey = oSorterConfig.key;
                var sActualPath = sSortKey;
                var bDescending = oSorterConfig.descending === true || oSorterConfig.descending === "true";
                var oTableInstance = this._oUIDynamicTable || this.byId("tblsubcon");
                var aColumns = oTableInstance ? oTableInstance.getColumns() : [];
                
                var oTargetCol = aColumns.find(function (oCol) {
                    return oCol.data("p13nKey") === sSortKey;
                });

                // Resolve sActualPath to the target "colX" key based on your working mapping approach
                if (oTargetCol) {
                    var iColIndex = aColumns.indexOf(oTargetCol);
                    sActualPath = "col" + (iColIndex + 1); 
                }

                // --- Sort Reusable Helper Function ---
                var fnCompareValues = function (oLeft, oRight) {
                    var vLeftVal = oLeft[sActualPath];
                    var vRightVal = oRight[sActualPath];
                    
                    if (vLeftVal === undefined || vLeftVal === null) { vLeftVal = ""; }
                    if (vRightVal === undefined || vRightVal === null) { vRightVal = ""; }

                    // Numeric check & sort
                    if (!isNaN(vLeftVal) && !isNaN(vRightVal) && vLeftVal !== "" && vRightVal !== "") {
                        return bDescending ? Number(vRightVal) - Number(vLeftVal) : Number(vLeftVal) - Number(vRightVal);
                    }

                    // String alphanumeric check & sort
                    vLeftVal = String(vLeftVal).toLowerCase();
                    vRightVal = String(vRightVal).toLowerCase();
                    
                    if (vLeftVal < vRightVal) { return bDescending ? 1 : -1; }
                    if (vLeftVal > vRightVal) { return bDescending ? -1 : 1; }
                    return 0;
                };

                // A. Sort the main Items
                aFilteredItems.sort(fnCompareValues);

                // B. Sort the Sub-Items (Maintaining correct parent relationships)
                aFilteredSubItems.sort(function (oLeft, oRight) {
                    // Group sub-items of the same ParentId together relative to sorted Parents
                    if (String(oLeft.ParentId) !== String(oRight.ParentId)) {
                        var iLeftParentIndex = aFilteredItems.findIndex(function (p) { return String(p.RootId) === String(oLeft.ParentId); });
                        var iRightParentIndex = aFilteredItems.findIndex(function (p) { return String(p.RootId) === String(oRight.ParentId); });
                        return iLeftParentIndex - iRightParentIndex;
                    }
                    // If they belong to the exact same parent, sort them amongst themselves
                    return fnCompareValues(oLeft, oRight);
                });
            }

            // 3. Apply Payload to Model
            var oFinalPayload = {
                Header: oDeepTable.Header,
                SubHeader: oDeepTable.SubHeader,
                Items: aFilteredItems,
                SubItems: aFilteredSubItems
            };
            var aFinalDataSet = this._fnGenerateDataSet(oFinalPayload);
            oSubconModel.setProperty("/ItemsSet", aFinalDataSet);
            oSubconModel.refresh(true);
        }, */
       onTablePersoApplyRules: function (aFilters, aSorters) {
            if ( ( aFilters && aFilters.length > 0 ) || (aSorters && aSorters.length > 0)) {
                debugger;
            }
            var oSubconModel = this.getModel("subconModel");
            var oDeepTable = oSubconModel.getProperty("/deepDynamicTable");
            if (!oDeepTable || !oDeepTable.Items) { return; }

            var aItemsCopy = JSON.parse(JSON.stringify(oDeepTable.Items));
            var aSubItemsRaw = oDeepTable.SubItems || [];

            // --- ELIMINATE LABEL HEADERS / DUMMY ROWS ---
            // Filter out the static text label rows (e.g., where RootId or ParentId indicates a sub-header row)
            var aSubItemsCopy = JSON.parse(JSON.stringify(
                aSubItemsRaw.filter(function (oSub) {
                    // Adjust this condition if your sub-header uses a different property (e.g., oSub.RootId !== "99")
                    return String(oSub.RootId) !== "99" && String(oSub.ParentId) !== "99";
                })
            ));

            var aFilteredItems = aItemsCopy;
            var aFilteredSubItems = aSubItemsCopy;

            // 1. Filtering Logic
            var bHasFilters = aFilters && aFilters.some(function (f) {
                return (f.value1 !== undefined && f.value1 !== null && f.value1 !== "") || (f.values && f.values.length > 0);
            });

            if (bHasFilters) {
                aFilteredItems = aItemsCopy.filter(function (oItem) {
                    var aChildren = aSubItemsCopy.filter(function (oSub) {
                        return String(oSub.ParentId) === String(oItem.RootId);
                    });
                    var bMainMatches = this._evalPersoRowMatches(oItem, aFilters);
                    var bSubMatches = aChildren.some(function (oSub) {
                        return this._evalPersoRowMatches(oSub, aFilters);
                    }.bind(this));
                    return bMainMatches || bSubMatches;
                }.bind(this));

                var aValidRootIds = aFilteredItems.map(function (oItem) { return String(oItem.RootId); });
                aFilteredSubItems = aSubItemsCopy.filter(function (oSub) {
                    return aValidRootIds.indexOf(String(oSub.ParentId)) !== -1;
                });
            }

            // 2. Sorting Logic
            if (aSorters && aSorters.length > 0) {
                var oSorterConfig = aSorters[0];
                var sSortKey = oSorterConfig.key;
                var sActualPath = sSortKey;
                var bDescending = oSorterConfig.descending === true || oSorterConfig.descending === "true";
                var oTableInstance = this._oUIDynamicTable || this.byId("tblsubcon");
                var aColumns = oTableInstance ? oTableInstance.getColumns() : [];
                
                var oTargetCol = aColumns.find(function (oCol) {
                    return oCol.data("p13nKey") === sSortKey;
                });

                if (oTargetCol) {
                    var iColIndex = aColumns.indexOf(oTargetCol);
                    sActualPath = "Col" + (iColIndex + 1); 
                }

                // --- Core Sort Comparator ---
                var fnCompareValues = function (oLeft, oRight) {
                    var vLeftVal = oLeft[sActualPath];
                    var vRightVal = oRight[sActualPath];
                    
                    if (vLeftVal === undefined || vLeftVal === null) { vLeftVal = ""; }
                    if (vRightVal === undefined || vRightVal === null) { vRightVal = ""; }
                    
                    var sLeftStr = String(vLeftVal).trim();
                    var sRightStr = String(vRightVal).trim();

                    // Strip commas for valid numeric parsing ("1,000" -> "1000")
                    var sLeftClean = sLeftStr.replace(/,/g, "");
                    var sRightClean = sRightStr.replace(/,/g, "");

                    var nLeft = Number(sLeftClean);
                    var nRight = Number(sRightClean);

                    var bLeftIsNum = sLeftClean !== "" && !isNaN(nLeft);
                    var bRightIsNum = sRightClean !== "" && !isNaN(nRight);

                    if (bLeftIsNum && bRightIsNum) {
                        return bDescending ? nRight - nLeft : nLeft - nRight;
                    }

                    if (bLeftIsNum && !bRightIsNum) { return -1; }
                    if (!bLeftIsNum && bRightIsNum) { return 1; }

                    var sLowLeft = sLeftStr.toLowerCase();
                    var sLowRight = sRightStr.toLowerCase();
                    
                    if (sLowLeft < sLowRight) { return bDescending ? 1 : -1; }
                    if (sLowLeft > sLowRight) { return bDescending ? -1 : 1; }
                    return 0;
                };

                // Step A: Sort main items
                aFilteredItems.sort(fnCompareValues);

                // Step B: Sort sub-items cleanly grouped under parents
                aFilteredSubItems.sort(function (oLeft, oRight) {
                    if (String(oLeft.ParentId) !== String(oRight.ParentId)) {
                        var iLeftParentIdx = aFilteredItems.findIndex(function (p) { return String(p.RootId) === String(oLeft.ParentId); });
                        var iRightParentIdx = aFilteredItems.findIndex(function (p) { return String(p.RootId) === String(oRight.ParentId); });
                        return iLeftParentIdx - iRightParentIdx;
                    }
                    return fnCompareValues(oLeft, oRight);
                });
            }

            // 3. Reassemble and push to Model
            var oFinalPayload = {
                Header: oDeepTable.Header,
                SubHeader: oDeepTable.SubHeader,
                Items: aFilteredItems,
                SubItems: aFilteredSubItems
            };
            var aFinalDataSet = this._fnGenerateDataSet(oFinalPayload);
            oSubconModel.setProperty("/ItemsSet", aFinalDataSet);
            oSubconModel.refresh(true);
             if (this._oVM) { 
                this._oVM.setModified(true);
            }
        },     
       _evalPersoRowMatches: function (oRowData, aFilters) {
            var oTableInstance = this._oUIDynamicTable || this.byId("tblsubcon");
            var aColumns = oTableInstance ? oTableInstance.getColumns() : [];

            return aFilters.every(function (oFilter) {
                var sKey = oFilter.key;
                var sResolvedPath = sKey; 
                
                // Find the UI5 Column by personalization key
                var oColumn = aColumns.find(function (oCol) { return oCol.data("p13nKey") === sKey; });
                
                if (oColumn) {
                    // Option A: If you store the "colX" key directly on the column custom data, e.g., data("modelPath")
                    // sResolvedPath = oColumn.data("modelPath"); 

                    // Option B: Fallback if your model data keys correspond to the index of the columns (e.g., Column 0 = col1)
                    var iColIndex = aColumns.indexOf(oColumn);
                    sResolvedPath = "Col" + (iColIndex + 1); // Yields "col1", "col2", etc.
                }

                // Now oRowData[sResolvedPath] will correctly grab oRowData["col1"] instead of undefined
                var vRowValue = oRowData[sResolvedPath];
                if (vRowValue === undefined || vRowValue === null) { vRowValue = ""; }
                vRowValue = String(vRowValue).toLowerCase();

                var aValues = oFilter.values || [];
                if (aValues.length > 0) {
                    return aValues.some(function (vVal) {
                        var sLowVal = String(vVal || "").toLowerCase();
                        if (oFilter.operator === "Contains") {
                            return vRowValue.indexOf(sLowVal) !== -1;
                        }
                        return vRowValue === sLowVal;
                    });
                }

                if (oFilter.operator === "BT") {
                    var sLowRange = String(oFilter.value1 || "").toLowerCase();
                    var sHighRange = String(oFilter.value2 || "").toLowerCase();
                    if (!sLowRange && !sHighRange) { return true; }
                    return Number(vRowValue) >= Number(sLowRange) && Number(vRowValue) <= Number(sHighRange);
                }

                var sCompareValue = String(oFilter.value1 || "").toLowerCase();
                if (!sCompareValue) { return true; }

                switch (oFilter.operator) {
                    case "Contains": return vRowValue.indexOf(sCompareValue) !== -1;
                    case "EQ": return vRowValue === sCompareValue;
                    case "GT": return Number(vRowValue) > Number(sCompareValue);
                    case "LT": return Number(vRowValue) < Number(sCompareValue);
                    default: return true;
                }
            });
        }
    });
});