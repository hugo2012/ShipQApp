sap.ui.define([
    "sap/ui/core/Control",
    "sap/m/Popover",
    "sap/m/VBox",
    "sap/m/Text",
    "sap/m/Title",
    "sap/m/Button",
    "sap/m/MessageBox"
], function (Control, Popover, VBox, Text, Title, Button, MessageBox) {
    "use strict";

    return Control.extend("com.bosh.svg.demo.control.ImageMap", {
        metadata: {
            properties: {
                imageSrc: {
                    type: "string"
                },
                viewBox: {
                    type: "string",
                    defaultValue: "0 0 1000 1000"
                }
            },
            aggregations: {
                hotspots: {
                    type: "sap.ui.core.Element",
                    multiple: true
                }
            },
            events: {
                press: {
                    parameters: {
                        target: {
                            type: "string"
                        }
                    }
                },
                addNew: {
                    parameters: {
                        x: {
                            type: "int"
                        },
                        y: {
                            type: "int"
                        }
                    }
                },
                deleteBox: {
                    parameters: {
                        index: {
                            type: "int"
                        }
                    }
                }
            }
        },

        renderer: function (oRm, oControl) {
            oRm.openStart("div", oControl).style("width", "100%").openEnd();
            oRm.write('<svg viewBox="' + oControl.getViewBox() + '" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:auto;">');
            oRm.write('<image href="' + oControl.getImageSrc() + '" width="100%" height="100%" />');

            oControl.getBinding("hotspots").getContexts().forEach(function (oContext, i) {
                var oData = oContext.getObject();
                /*        oRm.write('<rect class="pulse-hotspot" ');
                oRm.write('data-index="' + i + '" ');
                oRm.write('x="' + oData.x + '" y="' + oData.y + '" ');
                oRm.write('width="' + oData.w + '" height="' + oData.h + '" ');
                oRm.write(' />'); */
                // 1. Draw the Main Rectangle
                oRm.write('<rect class="pulse-hotspot" data-index="' + i + '" ');
                oRm.write('x="' + oData.x + '" y="' + oData.y + '" ');
                oRm.write('width="' + oData.w + '" height="' + oData.h + '" />');

                // 2. Draw the Resize Handle (Bottom-Right corner)
                oRm.write('<circle class="resize-handle" data-index="' + i + '" ');
                oRm.write('cx="' + (
                    oData.x + oData.w
                ) + '" cy="' + (
                    oData.y + oData.h
                ) + '" ');
                oRm.write('r="6" fill="white" stroke="red" stroke-width="2" style="cursor:nwse-resize;" />');
            });

            oRm.write('</svg>');
            oRm.close("div");
        },

        onAfterRendering1: function () {
            const aRects = this.getDomRef().querySelectorAll(".pulse-hotspot");
            aRects.forEach((oRect) => {
                oRect.addEventListener("mouseenter", (e) => this._handleHover(e));
                oRect.addEventListener("click", (e) => this._handleClick(e));
            });
        },
        /*  onAfterRendering: function() {
            const aRects = this.getDomRef().querySelectorAll(".pulse-hotspot");
            const oSvg = this.getDomRef().querySelector("svg");

            aRects.forEach((oRect) => {
                oRect.addEventListener("mousedown", (e) => this._handleMouseDown(e));
                 oRect.addEventListener("mouseenter", (e) => this._handleHover(e));
                oRect.addEventListener("click", (e) => this._handleClick(e));
            });

            // Attach move/up to the SVG or Window so the drag doesn't break if you move fast
            oSvg.addEventListener("mousemove", (e) => this._handleMouseMove(e));
            oSvg.addEventListener("mouseup", (e) => this._handleMouseUp(e));

            //const oSvg = this.getDomRef().querySelector("svg");
            //const aRects = this.getDomRef().querySelectorAll(".pulse-hotspot");

            // 1. ADD: Click on SVG Background to create new box
            oSvg.addEventListener("click", (e) => {
                // Only create if we click the background image, not an existing box
                if (e.target.tagName === "image") {
                    this._handleSvgClick(e);
                }
            });

            // 2. DELETE: Right-click on a box to delete it
            aRects.forEach((oRect) => {
                oRect.addEventListener("contextmenu", (e) => {
                    e.preventDefault(); // Stop the browser's default menu
                    this._handleRightClick(e);
                });
                
                // Keep your existing drag/hover listeners here...
                oRect.addEventListener("mousedown", (e) => this._handleMouseDown(e));
            });
        }, */
        onAfterRendering: function () {
            const oSvg = this.getDomRef().querySelector("svg");
            const aRects = this.getDomRef().querySelectorAll(".pulse-hotspot");
            const aHandles = this.getDomRef().querySelectorAll(".resize-handle");

            // Listen to the main rectangles for DRAGGING
            aRects.forEach((oRect) => {
                oRect.addEventListener("mousedown", (e) => this._handleMouseDown(e));
                oRect.addEventListener("contextmenu", (e) => {
                    e.preventDefault();
                    this._handleRightClick(e);
                });
                oRect.addEventListener("mouseenter", (e) => this._handleHover(e));
                oRect.addEventListener("click", (e) => this._handleClick(e));
            });

            // Listen to the circles for RESIZING
            aHandles.forEach((oHandle) => {
                oHandle.addEventListener("mousedown", (e) => this._handleMouseDown(e));
            });

            // Listen to the SVG for moving/resizing
            oSvg.addEventListener("mousemove", (e) => this._handleMouseMove(e));
            oSvg.addEventListener("mouseup", (e) => this._handleMouseUp(e));

            // Background click to add new box
            oSvg.addEventListener("click", (e) => {
                if (e.target.tagName === "image") 
                    this._handleSvgClick(e);
                
            });
        },
        _handleSvgClick: function (oEvent) {
            const oSvg = oEvent.currentTarget;
            const point = oSvg.createSVGPoint();
            point.x = oEvent.clientX;
            point.y = oEvent.clientY;
            const cursorPoint = point.matrixTransform(oSvg.getScreenCTM().inverse());

            // Fire a custom event that the Controller can listen to
            this.fireEvent("addNew", {
                x: Math.round(cursorPoint.x - 50),
                y: Math.round(cursorPoint.y - 50)
            });
        },

        _handleRightClick: function (oEvent) {
            const iIndex = oEvent.target.getAttribute("data-index");

            sap.m.MessageBox.confirm("Delete this hotspot?", {
                onClose: (sAction) => {
                    if (sAction === "OK") {
                        this.fireEvent("deleteBox", {index: iIndex});
                    }
                }
            });
        },
        // Add to your ImageMap.js controller logic
        _handleMouseDown: function (oEvent) {
            this._selectedElement = oEvent.target;
            this._dragging = true;

            // Calculate offset so the box doesn't "jump" to its top-left corner on click
            const svg = this.getDomRef().querySelector("svg");
            const point = svg.createSVGPoint();
            point.x = oEvent.clientX;
            point.y = oEvent.clientY;

            const cursorPoint = point.matrixTransform(svg.getScreenCTM().inverse());
            this._offsetX = cursorPoint.x - parseFloat(this._selectedElement.getAttribute("x"));
            this._offsetY = cursorPoint.y - parseFloat(this._selectedElement.getAttribute("y"));

            this._selectedElement.classList.add("dragging");
        },

        /*   _handleMouseMove: function(oEvent) {
            if (this._dragging && this._selectedElement) {
                const svg = this.getDomRef().querySelector("svg");
                const point = svg.createSVGPoint();
                point.x = oEvent.clientX;
                point.y = oEvent.clientY;
                
                const cursorPoint = point.matrixTransform(svg.getScreenCTM().inverse());
                
                // Update the DOM element immediately for smooth visual movement
                this._selectedElement.setAttribute("x", cursorPoint.x - this._offsetX);
                this._selectedElement.setAttribute("y", cursorPoint.y - this._offsetY);
            }
        }, */

        /*  _handleMouseUp: function(oEvent) {
            if (this._dragging) {
                this._dragging = false;
                const iIndex = this._selectedElement.getAttribute("data-index");
                const newX = Math.round(parseFloat(this._selectedElement.getAttribute("x")));
                const newY = Math.round(parseFloat(this._selectedElement.getAttribute("y")));

                // Update the Model so changes are "remembered"
                const oModel = this.getModel();
                const sPath = this.getBinding("hotspots").getContexts()[iIndex].getPath();
                oModel.setProperty(sPath + "/x", newX);
                oModel.setProperty(sPath + "/y", newY);
                
                this._selectedElement.classList.remove("dragging");
                this._selectedElement = null;
            }
        }, */
        _handleHover: function (oEvent) {
            const iIndex = oEvent.target.getAttribute("data-index");
            const oContext = this.getBinding("hotspots").getContexts()[iIndex].getObject();

            if (!this._oPopover) {
                this._oPopover = new Popover({placement: "Auto"});
            }

            this._oPopover.destroyContent();
            this._oPopover.addContent(new VBox({
                items: [
                    new Title(
                        {text: oContext.title}
                    ).addStyleClass("sapUiTinyMarginBottom"),
                    new Text(
                        {
                            text: "Details: " + oContext.details
                        }
                    )
                ]
            }).addStyleClass("sapUiContentPadding"));

            this._oPopover.openBy(oEvent.target);
        },

        _handleClick: function (oEvent) {
            const iIndex = oEvent.target.getAttribute("data-index");
            const oContext = this.getBinding("hotspots").getContexts()[iIndex].getObject();
            this.firePress({target: oContext.target});
        },
        // Snippet for the event handling logic inside ImageMap.js
        /* _handleMouseMove: function(oEvent) {
        if (!this._dragging || !this._selectedElement) return;

        const svg = this.getDomRef().querySelector("svg");
        const p = this._getCoordinates(oEvent, svg);

        if (this._selectedElement.classList.contains("resize-handle")) {
            // RESIZE: Change width/height based on handle move
            const iIndex = this._selectedElement.getAttribute("data-index");
            const oRect = svg.querySelectorAll(".pulse-hotspot")[iIndex];
            const newW = p.x - parseFloat(oRect.getAttribute("x"));
            const newH = p.y - parseFloat(oRect.getAttribute("y"));
            
            // Update DOM for smooth visual
            oRect.setAttribute("width", Math.max(20, newW));
            oRect.setAttribute("height", Math.max(20, newH));
            this._selectedElement.setAttribute("cx", p.x);
            this._selectedElement.setAttribute("cy", p.y);
        } else {
            // MOVE: Change x/y position
            this._selectedElement.setAttribute("x", p.x - this._offsetX);
            this._selectedElement.setAttribute("y", p.y - this._offsetY);
        }
    }, */

        /*     _getCoordinates: function(oEvent, oSvg) {
        const point = oSvg.createSVGPoint();
        point.x = oEvent.clientX;
        point.y = oEvent.clientY;
        return point.matrixTransform(oSvg.getScreenCTM().inverse());
    },
 */
        _getCoordinates: function (oEvent, oSvg) {
            const point = oSvg.createSVGPoint();
            point.x = oEvent.clientX;
            point.y = oEvent.clientY;
            return point.matrixTransform(oSvg.getScreenCTM().inverse());
        },
        // Inside webapp/control/ImageMap.js
        // _handleMouseMove: function(oEvent) {
        //     if (!this._dragging || !this._selectedElement) return;

        //     const svg = this.getDomRef().querySelector("svg");
        //     const p = this._getCoordinates(oEvent, svg); // Helper method for SVG coords
        //     const iIndex = this._selectedElement.getAttribute("data-index");

        //     // Get the actual rectangle associated with this index
        //     const oRect = svg.querySelectorAll(".pulse-hotspot")[iIndex];

        //     if (this._selectedElement.classList.contains("resize-handle")) {
        //         /** RESIZE LOGIC **/
        //         // New Width = Current Mouse X - Rect Starting X
        //         const newW = p.x - parseFloat(oRect.getAttribute("x"));
        //         // New Height = Current Mouse Y - Rect Starting Y
        //         const newH = p.y - parseFloat(oRect.getAttribute("y"));

        //         // Apply with a minimum size of 20px
        //         const finalW = Math.max(20, newW);
        //         const finalH = Math.max(20, newH);

        //         oRect.setAttribute("width", finalW);
        //         oRect.setAttribute("height", finalH);

        //         // Move the handle circle itself to stay on the corner
        //         this._selectedElement.setAttribute("cx", parseFloat(oRect.getAttribute("x")) + finalW);
        //         this._selectedElement.setAttribute("cy", parseFloat(oRect.getAttribute("y")) + finalH);
        //     } else {
        //         /** MOVE LOGIC **/
        //         oRect.setAttribute("x", p.x - this._offsetX);
        //         oRect.setAttribute("y", p.y - this._offsetY);

        //         // Move the handle circle along with the rectangle
        //         const oHandle = svg.querySelectorAll(".resize-handle")[iIndex];
        //         oHandle.setAttribute("cx", (p.x - this._offsetX) + parseFloat(oRect.getAttribute("width")));
        //         oHandle.setAttribute("cy", (p.y - this._offsetY) + parseFloat(oRect.getAttribute("height")));
        //     }
        // },
        _handleMouseMove: function (oEvent) {
            if (!this._dragging || !this._selectedElement) 
                return;
            

            const svg = this.getDomRef().querySelector("svg");
            const p = this._getCoordinates(oEvent, svg);
            const iIndex = this._selectedElement.getAttribute("data-index");

            // Find the associated rectangle and handle for this index
            const oRect = svg.querySelectorAll(".pulse-hotspot")[iIndex];
            const oHandle = svg.querySelectorAll(".resize-handle")[iIndex];

            if (this._selectedElement.classList.contains("resize-handle")) {
                // --- RESIZE MODE ---
                // Calculate new width/height based on mouse position relative to rect origin
                const newW = p.x - parseFloat(oRect.getAttribute("x"));
                const newH = p.y - parseFloat(oRect.getAttribute("y"));

                const finalW = Math.max(20, newW); // Min width 20
                const finalH = Math.max(20, newH); // Min height 20

                oRect.setAttribute("width", finalW);
                oRect.setAttribute("height", finalH);

                // Update handle position to follow the corner
                oHandle.setAttribute("cx", parseFloat(oRect.getAttribute("x")) + finalW);
                oHandle.setAttribute("cy", parseFloat(oRect.getAttribute("y")) + finalH);
            } else { // --- MOVE MODE ---
                const newX = p.x - this._offsetX;
                const newY = p.y - this._offsetY;

                oRect.setAttribute("x", newX);
                oRect.setAttribute("y", newY);

                // Move the handle along with the box
                oHandle.setAttribute("cx", newX + parseFloat(oRect.getAttribute("width")));
                oHandle.setAttribute("cy", newY + parseFloat(oRect.getAttribute("height")));
            }
        },
        _handleMouseUp: function (oEvent) {
            if (this._dragging) {
                this._dragging = false;
                const iIndex = this._selectedElement.getAttribute("data-index");
                const svg = this.getDomRef().querySelector("svg");
                const oRect = svg.querySelectorAll(".pulse-hotspot")[iIndex];

                // Sync the final values back to the JSON Model
                const oModel = this.getModel();
                const sPath = this.getBinding("hotspots").getContexts()[iIndex].getPath();

                oModel.setProperty(sPath + "/x", Math.round(parseFloat(oRect.getAttribute("x"))));
                oModel.setProperty(sPath + "/y", Math.round(parseFloat(oRect.getAttribute("y"))));
                oModel.setProperty(sPath + "/w", Math.round(parseFloat(oRect.getAttribute("width"))));
                oModel.setProperty(sPath + "/h", Math.round(parseFloat(oRect.getAttribute("height"))));

                this._selectedElement = null;
            }
        }
    });

});
